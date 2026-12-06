import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabase';
import { verifyPassword, signToken, sessionCookie } from '../../../../lib/auth';

export async function POST(request) {
  try {
    const { email, password } = await request.json();
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Please enter both your email and password.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: member } = await supabase
      .from('members')
      .select('*')
      .eq('email', email.toLowerCase().trim())
      .maybeSingle();

    if (!member) {
      return NextResponse.json(
        { error: 'No account found with this email address.' },
        { status: 401 }
      );
    }

    const ok = await verifyPassword(password, member.password_hash);
    if (!ok) {
      return NextResponse.json({ error: 'Incorrect password. Please try again.' }, { status: 401 });
    }

    if (!member.is_enabled) {
      return NextResponse.json(
        {
          error: 'Your account has been disabled by an admin. Please contact us.',
          code: 'DISABLED',
        },
        { status: 403 }
      );
    }

    if (member.approval_status === 'pending') {
      return NextResponse.json(
        {
          error: `Your ${member.platform} Id Not Approved By Admin`,
          code: 'WAITING',
          platform: member.platform,
        },
        { status: 403 }
      );
    }

    if (member.approval_status === 'rejected') {
      return NextResponse.json(
        {
          error: 'Your ID was rejected by an admin. Please contact us for help.',
          code: 'REJECTED',
        },
        { status: 403 }
      );
    }

    const token = signToken({ memberId: member.id, email: member.email, name: member.name });
    const res = NextResponse.json({
      success: true,
      member: {
        id: member.id,
        name: member.name,
        email: member.email,
        phone: member.phone,
        city: member.city,
        birthday: member.birthday,
        member_type: member.member_type,
        platform: member.platform,
        platform_id: member.platform_id,
        approval_status: member.approval_status,
      },
    });
    res.headers.set('Set-Cookie', sessionCookie('ct_session', token));
    return res;
  } catch (err) {
    console.error('Login exception:', err);
    return NextResponse.json({ error: 'Server error. Please try again.' }, { status: 500 });
  }
}
