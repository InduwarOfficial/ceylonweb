export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { signToken, sessionCookie, verifyPassword } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';

const DEFAULT_ADMIN_EMAIL = 'ceylontraders379@gmail.com';

// The owner is the account in the environment variables (fallback below).
// Extra admins live in the `admins` table with the sections they may open.
export async function POST(request) {
  try {
    const { email, password } = await request.json();
    const cleanEmail = String(email || '').toLowerCase().trim();
    const cleanPassword = String(password || '');

    if (!cleanEmail || !cleanPassword) {
      return NextResponse.json({ error: 'Please enter your email and password.' }, { status: 400 });
    }

    // 1) the owner account (environment variables)
    const ownerEmail = (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).toLowerCase().trim();
    const ownerPassword = process.env.ADMIN_PASSWORD || 'admin123';
    if (cleanEmail === ownerEmail && cleanPassword === ownerPassword) {
      return signIn({
        email: ownerEmail,
        name: 'Owner',
        sections: ['all'],
        owner: true,
      });
    }

    // 2) an admin added from the console
    try {
      const supabase = getSupabaseAdmin();
      const { data, error } = await supabase
        .from('admins')
        .select('id, name, email, password_hash, sections, is_owner')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (!error && data && data.password_hash) {
        const ok = await verifyPassword(cleanPassword, data.password_hash);
        if (ok) {
          return signIn({
            id: data.id,
            email: data.email,
            name: data.name || data.email.split('@')[0],
            sections: data.is_owner ? ['all'] : Array.isArray(data.sections) ? data.sections : [],
            owner: !!data.is_owner,
          });
        }
        return NextResponse.json({ error: 'Incorrect email or password.' }, { status: 401 });
      }
    } catch (e) {
      console.error('[admin/login] admins table lookup failed:', e?.message || e);
    }

    return NextResponse.json({ error: 'Incorrect email or password.' }, { status: 401 });
  } catch {
    return NextResponse.json({ error: 'Server error. Please try again.' }, { status: 500 });
  }
}

function signIn(admin) {
  const token = signToken({
    admin: true,
    id: admin.id || null,
    email: admin.email,
    name: admin.name,
    sections: admin.sections,
    owner: !!admin.owner,
  });
  const res = NextResponse.json({
    success: true,
    admin: { name: admin.name, email: admin.email, sections: admin.sections, owner: !!admin.owner },
  });
  res.headers.set('Set-Cookie', sessionCookie('ct_admin', token, 60 * 60 * 24 * 7));
  return res;
}
