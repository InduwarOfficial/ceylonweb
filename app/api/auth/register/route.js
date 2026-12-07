import { NextResponse } from 'next/server';
import { getSupabaseAdmin, PLATFORMS } from '../../../../lib/supabase';
import { hashPassword } from '../../../../lib/auth';
import { sendAdminNotification } from '../../../../lib/mailer';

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

    const { data: member, error } = await supabase
      .from('members')
      .insert({
        name: String(name).trim(),
        email: email.toLowerCase().trim(),
        phone: String(phone).trim(),
        city: String(city).trim(),
        birthday,
        password_hash: passwordHash,
        member_type: memberType,
        platform: finalPlatform,
        platform_id: finalPlatformId,
        approval_status: approvalStatus,
        is_enabled: true,
        avatar: cleanAvatar,
      })
      .select('id, name, email, member_type, platform, platform_id, approval_status, avatar')
      .single();

    if (error && /avatar/i.test(error.message || '')) {
      const retry = await supabase
        .from('members')
        .insert({
          name: String(name).trim(),
          email: email.toLowerCase().trim(),
          phone: String(phone).trim(),
          city: String(city).trim(),
          birthday,
          password_hash: passwordHash,
          member_type: memberType,
          platform: finalPlatform,
          platform_id: finalPlatformId,
          approval_status: approvalStatus,
          is_enabled: true,
        })
        .select('id, name, email, member_type, platform, platform_id, approval_status')
        .single();
      if (!retry.error && retry.data) {
        return NextResponse.json({
          success: true,
          member: retry.data,
          approvalStatus,
          message: 'Registration complete. You can sign in now.',
        });
      }
    }

    if (error) {
      console.error('Register error:', error);
      return NextResponse.json(
        {
          error: 'Registration failed. Please try again.',
          code: 'DB_ERROR',
          detail: error.message,
        },
        { status: 500 }
      );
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
        approvalStatus === 'pending'
          ? `Registration complete. Your ${finalPlatform} ID is waiting for admin approval — you can sign in as soon as it is verified.`
          : 'Registration complete. You can sign in now.',
      member,
    });
  } catch (err) {
    console.error('Register exception:', err);
    return NextResponse.json({ error: 'Server error. Please try again.' }, { status: 500 });
  }
}
