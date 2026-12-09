import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabase';
import { verifyPassword, signToken, sessionCookie } from '../../../../lib/auth';

const DEFAULT_ADMIN_EMAIL = 'ceylontraders379@gmail.com';

export async function POST(request) {
  try {
    const { email, password } = await request.json();
    if (!email || !password) {
      return NextResponse.json(
        { error: 'Please enter both your email and password.' },
        { status: 400 }
      );
    }

    // The site's own Sign In also accepts the admin account: entering the admin
    // email + password here signs straight into /admin (one cookie, one click).
    const adminEmail = (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).toLowerCase().trim();
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';
    if (
      String(email).toLowerCase().trim() === adminEmail &&
      String(password) === adminPassword
    ) {
      const adminToken = signToken({ admin: true, email: adminEmail });
      const adminRes = NextResponse.json({ success: true, admin: true, redirect: '/admin' });
      adminRes.headers.set('Set-Cookie', sessionCookie('ct_admin', adminToken, 60 * 60 * 24 * 7));
      return adminRes;
    }

    const supabase = getSupabaseAdmin();

    /* An admin account created in the console signs in here too — the same
       email + password the owner typed when adding them. Without this the site
       said "no account found" and the new admin thought the login was broken. */
    const asAdmin = await tryAdminLogin(supabase, email, password);
    if (asAdmin) {
      if (asAdmin.error) {
        return NextResponse.json({ error: asAdmin.error, code: asAdmin.code }, { status: asAdmin.status });
      }
      const adminToken = signToken({
        admin: true,
        id: asAdmin.admin.id || null,
        email: asAdmin.admin.email,
        name: asAdmin.admin.name,
        sections: asAdmin.admin.sections,
        owner: !!asAdmin.admin.owner,
      });
      const adminRes = NextResponse.json({ success: true, admin: true, redirect: '/admin' });
      adminRes.headers.set('Set-Cookie', sessionCookie('ct_admin', adminToken, 60 * 60 * 24 * 7));
      return adminRes;
    }

    // Right email, wrong password — say so instead of "no account found".
    if (String(email).toLowerCase().trim() === adminEmail) {
      return NextResponse.json({ error: 'Incorrect password. Please try again.' }, { status: 401 });
    }

    const { data: member, error: memberError } = await supabase
      .from('members')
      .select('*')
      .eq('email', email.toLowerCase().trim())
      .maybeSingle();

    if (memberError) {
      console.error('Login lookup error:', memberError);
      return NextResponse.json(
        {
          error:
            'We could not reach the member database. Please try again in a moment, or contact us.',
          code: 'DB_ERROR',
          detail: memberError.message,
        },
        { status: 500 }
      );
    }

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
        avatar: member.avatar || '',
      },
    });
    res.headers.set('Set-Cookie', sessionCookie('ct_session', token));
    return res;
  } catch (err) {
    console.error('Login exception:', err);
    return NextResponse.json({ error: 'Server error. Please try again.' }, { status: 500 });
  }
}

/*
  Look up the `admins` table for this email. Returns:
    null                      → not an admin email, carry on as a member
    { error, code, status }   → it is an admin, but the sign-in was refused
    { admin }                 → signed in as an admin
*/
async function tryAdminLogin(supabase, email, password) {
  const cleanEmail = String(email || '').toLowerCase().trim();
  if (!cleanEmail) return null;

  try {
    let { data, error } = await supabase
      .from('admins')
      .select('id, name, email, password_hash, sections, is_owner, is_disabled')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (error && /is_disabled/i.test(error.message || '')) {
      const retry = await supabase
        .from('admins')
        .select('id, name, email, password_hash, sections, is_owner')
        .eq('email', cleanEmail)
        .maybeSingle();
      data = retry.data;
      error = retry.error;
    }

    if (error || !data) return null;
    if (!data.password_hash) return null;

    const ok = await verifyPassword(password, data.password_hash);
    if (!ok) {
      return {
        error: 'Incorrect password. Please try again.',
        code: 'BAD_PASSWORD',
        status: 401,
      };
    }

    if (data.is_disabled) {
      return {
        error: 'This admin account is disabled. Ask the owner to switch it back on.',
        code: 'ADMIN_DISABLED',
        status: 403,
      };
    }

    return {
      admin: {
        id: data.id,
        name: data.name || data.email.split('@')[0],
        email: data.email,
        sections: data.is_owner ? ['all'] : Array.isArray(data.sections) ? data.sections : [],
        owner: !!data.is_owner,
      },
    };
  } catch (e) {
    console.error('[auth/login] admin fallback failed:', e?.message || e);
    return null;
  }
}
