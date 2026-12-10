export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getMemberSession } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';
import { sendVerifyCode, sendVerifiedEmail } from '../../../../lib/mailer';
import { randomInt } from 'crypto';

/*
  ROUND 53 — email verification for members.

    POST { action: 'send' }          → email a fresh 6 digit code
    POST { action: 'check', code }   → confirm it and mark the member verified
*/

function newCode() {
  // a real random number, not Math.random
  return String(randomInt(100000, 1000000));
}

// turns a raw database/sending failure into something the member can act on
function explain(err) {
  const msg = String((err && err.message) || err || '');
  if (/relation .*member_verifications.* does not exist|42P01/i.test(msg))
    return 'Email verification is not set up yet. Run supabase/INSTALL-ALL.sql once in Supabase.';
  if (/gen_random_uuid|42883/i.test(msg))
    return 'The database needs the pgcrypto extension. Run supabase/INSTALL-ALL.sql again.';
  if (/email_verified/i.test(msg))
    return 'The members table is missing the email_verified column. Run supabase/INSTALL-ALL.sql.';
  if (/duplicate key|23505/i.test(msg))
    return 'A code was just created. Wait a second and press Send a new code again.';
  if (/permission|42501/i.test(msg))
    return 'The site cannot write to the database. Check SUPABASE_SERVICE_ROLE_KEY on Vercel.';
  return 'Could not finish that just now. Please try again in a moment.';
}

async function loadMember(supabase, memberId) {
  let { data, error } = await supabase
    .from('members')
    .select('id, name, email, email_verified')
    .eq('id', memberId)
    .maybeSingle();

  // an older database without the column yet — treat everyone as unverified
  if (error && /email_verified/i.test(error.message || '')) {
    const retry = await supabase
      .from('members')
      .select('id, name, email')
      .eq('id', memberId)
      .maybeSingle();
    data = retry.data ? { ...retry.data, email_verified: false } : null;
    error = retry.error;
  }
  return { member: data, error };
}

async function settings(supabase) {
  try {
    const { data } = await supabase.from('site_settings').select('*').eq('id', 1).single();
    return data || {};
  } catch {
    return {};
  }
}

export async function POST(request) {
  const session = getMemberSession(request);
  if (!session) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

  try {
    const body = await request.json().catch(() => ({}));
    const action = String(body.action || 'send');
    const supabase = getSupabaseAdmin();

    const { member } = await loadMember(supabase, session.memberId);
    if (!member) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });

    if (member.email_verified) {
      return NextResponse.json({
        success: true,
        verified: true,
        message: 'Your email is already verified.',
      });
    }

    const config = await settings(supabase);
    if (config.verify_enabled === false) {
      return NextResponse.json({
        success: true,
        verified: false,
        disabled: true,
        message: 'Email verification is switched off, so there is nothing to confirm.',
      });
    }

    const minutes = Math.min(180, Math.max(5, parseInt(config.verify_minutes || '30', 10) || 30));

    /* ---------------- send a code ---------------- */
    if (action === 'send') {
      const code = newCode();
      const { error } = await supabase.from('member_verifications').insert({
        member_id: member.id,
        code,
        expires_at: new Date(Date.now() + minutes * 60 * 1000).toISOString(),
      });

      if (error) {
        if (error.code === '42P01' || /does not exist|schema cache/i.test(error.message || '')) {
          return NextResponse.json(
            { error: 'Run supabase/INSTALL-ALL.sql once so email verification can work.' },
            { status: 500 }
          );
        }
        console.error('[member/verify] insert failed:', error.message);
        return NextResponse.json({ error: explain(error) }, { status: 500 });
      }

      const sent = await sendVerifyCode({
        to: member.email,
        name: member.name,
        code,
        minutes,
      });

      if (!sent.sent) {
        return NextResponse.json(
          {
            error: sent.reason
              ? `The code was created but the email could not be sent — ${sent.reason}`
              : 'The code was created but the email could not be sent. Check Admin → Email.',
            email_failed: true,
          },
          { status: 502 }
        );
      }

      return NextResponse.json({
        success: true,
        sent: true,
        minutes,
        message: `Code sent to ${member.email}. It works for ${minutes} minutes.`,
      });
    }

    /* ---------------- check the code ---------------- */
    const code = String(body.code || '').replace(/\D/g, '');
    if (code.length !== 6) {
      return NextResponse.json({ error: 'Type all 6 digits of the code.' }, { status: 400 });
    }

    const { data: rows, error: readErr } = await supabase
      .from('member_verifications')
      .select('id, code, expires_at, used, attempts')
      .eq('member_id', member.id)
      .eq('used', false)
      .order('created_at', { ascending: false })
      .limit(5);

    if (readErr) {
      if (readErr.code === '42P01' || /does not exist|schema cache/i.test(readErr.message || '')) {
        return NextResponse.json(
          { error: 'Run supabase/INSTALL-ALL.sql once so email verification can work.' },
          { status: 500 }
        );
      }
      console.error('[member/verify] read failed:', readErr.message);
      return NextResponse.json({ error: explain(readErr) }, { status: 500 });
    }

    const live = (rows || []).filter(
      (r) => new Date(r.expires_at).getTime() > Date.now() && (r.attempts || 0) < 6
    );
    const hit = live.find((r) => r.code === code);

    if (!hit) {
      // count the miss so six wrong guesses retire the code
      if (live[0]) {
        await supabase
          .from('member_verifications')
          .update({ attempts: (live[0].attempts || 0) + 1 })
          .eq('id', live[0].id);
      }
      const expired = (rows || []).length > 0;
      return NextResponse.json(
        {
          error: expired
            ? 'That code is not right, or it has expired. Send a new one.'
            : 'That code is not right. Send a new one.',
        },
        { status: 400 }
      );
    }

    await supabase.from('member_verifications').update({ used: true }).eq('id', hit.id);

    let { error: saveErr } = await supabase
      .from('members')
      .update({ email_verified: true, email_verified_at: new Date().toISOString() })
      .eq('id', member.id);

    if (saveErr && /email_verified/i.test(saveErr.message || '')) {
      const retry = await supabase
        .from('members')
        .update({ email_verified: true })
        .eq('id', member.id);
      saveErr = retry.error;
    }
    if (saveErr) {
      console.error('[member/verify] save failed:', saveErr.message);
      return NextResponse.json({ error: explain(saveErr) }, { status: 500 });
    }

    // the "you are confirmed" email — never let it block the verification
    try {
      await sendVerifiedEmail({ to: member.email, name: member.name });
    } catch (err) {
      console.error('[member/verify] confirmed email failed:', err?.message || err);
    }

    return NextResponse.json({
      success: true,
      verified: true,
      message: 'Email verified — a confirmation email is on its way.',
    });
  } catch (e) {
    console.error('[member/verify] POST error:', e?.message || e);
    return NextResponse.json({ error: explain(e) }, { status: 500 });
  }
}

// the dashboard asks for the current state when it loads
export async function GET(request) {
  const session = getMemberSession(request);
  if (!session) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

  try {
    const supabase = getSupabaseAdmin();
    const { member } = await loadMember(supabase, session.memberId);
    if (!member) return NextResponse.json({ error: 'Please sign in again.' }, { status: 401 });

    const config = await settings(supabase);
    return NextResponse.json({
      verified: !!member.email_verified,
      enabled: config.verify_enabled !== false,
      minutes: parseInt(config.verify_minutes || '30', 10) || 30,
      email: member.email,
    });
  } catch (e) {
    console.error('[member/verify] GET error:', e?.message || e);
    return NextResponse.json({ verified: false, enabled: true, minutes: 30 });
  }
}
