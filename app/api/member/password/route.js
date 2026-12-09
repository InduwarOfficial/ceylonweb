export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getMemberSession, hashPassword, verifyPassword } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';

// A member changing their own password. The current password has to be right,
// and the new one is hashed with the same bcrypt helper the register page uses.
export async function POST(request) {
  const session = getMemberSession(request);
  if (!session) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

  try {
    const body = await request.json();
    const current = String(body.current_password || '');
    const next = String(body.new_password || '');
    const confirm = String(body.confirm_password || '');

    if (!current) {
      return NextResponse.json({ error: 'Type your current password.' }, { status: 400 });
    }
    if (next.length < 6) {
      return NextResponse.json(
        { error: 'Your new password must be at least 6 characters.' },
        { status: 400 }
      );
    }
    if (next !== confirm) {
      return NextResponse.json({ error: 'The two new passwords do not match.' }, { status: 400 });
    }
    if (next === current) {
      return NextResponse.json(
        { error: 'Your new password is the same as the old one. Choose a different one.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: member, error } = await supabase
      .from('members')
      .select('id, password_hash')
      .eq('id', session.memberId)
      .maybeSingle();

    if (error) throw error;
    if (!member) return NextResponse.json({ error: 'That account no longer exists.' }, { status: 404 });

    const ok = await verifyPassword(current, member.password_hash || '');
    if (!ok) {
      return NextResponse.json({ error: 'That current password is not correct.' }, { status: 401 });
    }

    const passwordHash = await hashPassword(next);
    const { error: updateError } = await supabase
      .from('members')
      .update({ password_hash: passwordHash })
      .eq('id', member.id);

    if (updateError) throw updateError;

    return NextResponse.json({
      success: true,
      message: 'Password changed. Use the new one the next time you sign in.',
    });
  } catch (e) {
    console.error('[member/password] POST error:', e);
    return NextResponse.json(
      { error: 'Could not change the password just now. Please try again.' },
      { status: 500 }
    );
  }
}
