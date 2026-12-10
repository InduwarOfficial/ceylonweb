import { NextResponse } from 'next/server';
import { getSupabaseAdmin, PLATFORMS } from '../../../../lib/supabase';
import { hashPassword } from '../../../../lib/auth';
import { sendAdminNotification, sendVerifyCode } from '../../../../lib/mailer';
import { randomInt } from 'crypto';
import { normalizeId, findTakenId } from '../../../../lib/ids';

/* Sri Lankan numbers only, in the two shapes people actually type:
     0771234567      → nine digits after the leading 0
     +94771234567    → nine digits after +94
    94771234567     → same, without the plus
   Anything else is refused with a plain-English reason. */
function normalisePhone(input) {
  const raw = String(input || '').replace(/[\s()\-]/g, '');
  if (!raw) return { error: 'Please enter your phone number.' };

  let digits = '';
  if (raw.startsWith('+94')) digits = raw.slice(3);
  else if (raw.startsWith('0094')) digits = raw.slice(4);
  else if (raw.startsWith('94') && raw.length > 9) digits = raw.slice(2);
  else if (raw.startsWith('0')) digits = raw.slice(1);
  else digits = raw;

  if (!/^\d+$/.test(digits)) {
    return { error: 'A phone number can only contain digits.' };
  }
  if (digits.length !== 9) {
    return {
      error:
        'Enter the phone number with 9 digits after 0 or after +94 — for example 0771234567 or +94771234567.',
    };
  }
  return { phone: `+94${digits}` };
}

function cleanCountry(value) {
  const name = String(value || '').trim();
  return name || 'Sri Lanka';
}

export async function POST(request) {
  try {
    const body = await request.json();
    const {
      memberType,
      name,
      email,
      phone,
      city,
      birthday,
      password,
      confirmPassword,
      platform,
      platformId,
      avatar,
    } = body;

    if (!name || !email || !phone || !city || !birthday || !password || !confirmPassword) {
      return NextResponse.json({ error: 'Please complete every field.' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    const phoneCheck = normalisePhone(phone);
    if (phoneCheck.error) {
      return NextResponse.json({ error: phoneCheck.error }, { status: 400 });
    }
    const cleanPhone = phoneCheck.phone;
    const country = cleanCountry(body.country);
    const province =
      country.toLowerCase() === 'sri lanka' ? String(body.province || '').trim() : '';
    if (country.toLowerCase() === 'sri lanka' && !province) {
      return NextResponse.json({ error: 'Please select your province.' }, { status: 400 });
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: 'Your password must be at least 6 characters.' },
        { status: 400 }
      );
    }
    if (password !== confirmPassword) {
      return NextResponse.json({ error: 'The two passwords do not match.' }, { status: 400 });
    }
    if (!['new', 'existing'].includes(memberType)) {
      return NextResponse.json(
        { error: 'Please choose a member type (New or Existing).' },
        { status: 400 }
      );
    }

    // Optional profile photo (already squared + compressed in the browser).
    const cleanAvatar =
      avatar && /^data:image\/(png|jpe?g|webp);base64,/i.test(String(avatar)) &&
      String(avatar).length < 400000
        ? String(avatar)
        : '';

    const supabase = getSupabaseAdmin();

    const { data: existing, error: existingError } = await supabase
      .from('members')
      .select('id')
      .eq('email', email.toLowerCase().trim())
      .maybeSingle();

    if (existingError) {
      console.error('Register lookup error:', existingError);
      return NextResponse.json(
        {
          error: 'We could not reach the member database. Please try again in a moment.',
          code: 'DB_ERROR',
          detail: existingError.message,
        },
        { status: 500 }
      );
    }

    if (existing) {
      return NextResponse.json(
        { error: 'This email is already registered. Please sign in instead.' },
        { status: 400 }
      );
    }

    let approvalStatus = 'approved';
    let finalPlatform = null;
    let finalPlatformId = null;

    if (memberType === 'existing') {
      if (!platform || !PLATFORMS.includes(platform)) {
        return NextResponse.json(
          { error: 'Please select a platform (Exness, Neex, Mexc, Weex or Binance).' },
          { status: 400 }
        );
      }
      if (!platformId || !String(platformId).trim()) {
        return NextResponse.json(
          { error: `Please enter your ${platform} ID.` },
          { status: 400 }
        );
      }
      finalPlatform = platform;
      finalPlatformId = String(platformId).trim();

      /* ROUND 53 — one account, one member.
         A verified ID cannot be used again, and neither can one that is still
         waiting for approval. The platform does not matter: the same number on
         Exness today and Binance tomorrow is still the same trading account. */
      const taken = await findTakenId(supabase, finalPlatformId);
      if (taken.taken) {
        return NextResponse.json({ error: taken.message, code: taken.code }, { status: 409 });
      }

      // Is this ID already verified by an admin?
      const { data: saved, error: savedError } = await supabase
        .from('saved_ids')
        .select('id')
        .eq('platform', finalPlatform)
        .eq('platform_id', finalPlatformId)
        .maybeSingle();

      if (savedError) {
        console.error('Saved ID lookup error:', savedError);
      }

      approvalStatus = saved ? 'approved' : 'pending';
    }

    const passwordHash = await hashPassword(password);

    // Newest columns first; an older database simply drops the ones it does
    // not have yet instead of failing the whole registration.
    const fullRow = {
      name: String(name).trim(),
      email: email.toLowerCase().trim(),
      phone: cleanPhone,
      city: String(city).trim(),
      birthday,
      password_hash: passwordHash,
      member_type: memberType,
      platform: finalPlatform,
      platform_id: finalPlatformId,
      approval_status: approvalStatus,
      is_enabled: true,
      avatar: cleanAvatar,
      country,
      province: province || null,
      email_verified: false,
    };

    const attempts = [
      fullRow,
      { ...fullRow, avatar: undefined, country: undefined, province: undefined, email_verified: undefined },
      { ...fullRow, avatar: undefined, country: undefined, province: undefined, email_verified: undefined },
    ];

    let member = null;
    let error = null;
    for (const row of attempts) {
      const clean = Object.fromEntries(Object.entries(row).filter(([, v]) => v !== undefined));
      const res = await supabase
        .from('members')
        .insert(clean)
        .select('id, name, email, member_type, platform, platform_id, approval_status, avatar')
        .single();
      member = res.data;
      error = res.error;
      if (!error) break;
      // two people pressed Register at the same moment with the same ID
      if (error.code === '23505' || /duplicate key|platform_id_key/i.test(error.message || '')) {
        return NextResponse.json(
          {
            error:
              'This trading account ID was registered a moment ago. Sign in with that account, or contact us if it is not yours.',
          },
          { status: 409 }
        );
      }
      // only retry when a column we just added is missing
      if (!/avatar|country|province|email_verified/i.test(error.message || '')) break;
    }

    if (error || !member) {
      console.error('Register error:', error);
      return NextResponse.json(
        {
          error: 'Registration failed. Please try again.',
          code: 'DB_ERROR',
          detail: error?.message,
        },
        { status: 500 }
      );
    }

    // A six digit code lands in the member's inbox; the dashboard asks for it.
    let verifyNote = '';
    try {
      const sent = await startVerification(supabase, member, country);
      if (sent?.sent) verifyNote = ' We also emailed you a 6 digit code to confirm your address.';
      else if (sent?.reason) verifyNote = ` (The verification email could not be sent: ${sent.reason})`;
    } catch (mailErr) {
      console.error('Verification email failed:', mailErr.message);
    }

    // Notify the admin when the ID needs manual approval
    if (approvalStatus === 'pending') {
      try {
        await sendAdminNotification({
          name: member.name,
          email: member.email,
          platform: finalPlatform,
          platformId: finalPlatformId,
        });
      } catch (mailErr) {
        console.error('Admin notification email failed:', mailErr.message);
        // Never fail the registration because of email
      }
    }

    return NextResponse.json({
      success: true,
      approvalStatus,
      message:
        (approvalStatus === 'pending'
          ? `Registration complete. Your ${finalPlatform} ID is waiting for admin approval — you can sign in as soon as it is verified.`
          : 'Registration complete. You can sign in now.') + verifyNote,
      member,
    });
  } catch (err) {
    console.error('Register exception:', err);
    return NextResponse.json({ error: 'Server error. Please try again.' }, { status: 500 });
  }
}

/* -------------------------------------------------------------------------
   ROUND 53 — email verification.

   The code is generated here, stored in member_verifications with a short
   life, and emailed to the member. The admin can switch the whole thing off
   (or send it to its own inbox) from Admin → Email.
   ------------------------------------------------------------------------- */
async function startVerification(supabase, member, country) {
  try {
    const { data: settings } = await supabase
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .single();

    if (settings && settings.verify_enabled === false) {
      return { skipped: true, reason: 'Email verification is switched off.' };
    }

    const minutes = Math.min(180, Math.max(5, parseInt(settings?.verify_minutes || '30', 10) || 30));
    const code = String(randomInt(100000, 1000000));

    const { error } = await supabase.from('member_verifications').insert({
      member_id: member.id,
      code,
      expires_at: new Date(Date.now() + minutes * 60 * 1000).toISOString(),
    });

    if (error) {
      console.error('Verification code could not be saved:', error.message);
      return { sent: false, reason: 'the verification table is not set up yet' };
    }

    const sent = await sendVerifyCode({
      to: member.email,
      name: member.name,
      code,
      minutes,
    });

    return { ...sent, minutes };
  } catch (e) {
    console.error('startVerification failed:', e.message);
    return { sent: false, reason: e.message };
  }
}
