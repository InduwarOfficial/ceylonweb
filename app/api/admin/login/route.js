export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { signToken, sessionCookie, verifyPassword } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';

const DEFAULT_ADMIN_EMAIL = 'ceylontraders379@gmail.com';

// The owner is the account in the environment variables (fallback below).
// Extra admins live in the `admins` table with the sections they may open.
// Since R53 the owner can also change their own password, which is then kept
// as a hash on the owner row in the same table — that hash wins over the
// environment password.
export async function POST(request) {
  try {
    const { email, password } = await request.json();
    const cleanEmail = String(email || '').toLowerCase().trim();
    const cleanPassword = String(password || '');

    if (!cleanEmail || !cleanPassword) {
      return NextResponse.json({ error: 'Please enter your email and password.' }, { status: 400 });
    }

    const ownerEmail = (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).toLowerCase().trim();
    const ownerPassword = process.env.ADMIN_PASSWORD || 'admin123';
    const isOwnerEmail = cleanEmail === ownerEmail;

    let supabase = null;
    let tableMissing = false;
    let row = null;

    try {
      supabase = getSupabaseAdmin();
      const { data, error } = await supabase
        .from('admins')
        .select('id, name, email, password_hash, sections, is_owner, is_disabled')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (error) {
        if (error.code === '42P01' || /does not exist|schema cache/i.test(error.message || '')) {
          tableMissing = true;
        } else if (/is_disabled/i.test(error.message || '')) {
          // an older table without the disable switch
          const retry = await supabase
            .from('admins')
            .select('id, name, email, password_hash, sections, is_owner')
            .eq('email', cleanEmail)
            .maybeSingle();
          row = retry.data || null;
        } else {
          console.error('[admin/login] admins lookup failed:', error.message);
        }
      } else {
        row = data || null;
      }
    } catch (e) {
      console.error('[admin/login] admins table lookup failed:', e?.message || e);
      tableMissing = true;
    }

    // 1) an admin row created in the console (or the owner's saved password)
    if (row && row.password_hash) {
      const ok = await verifyPassword(cleanPassword, row.password_hash);
      if (!ok) {
        // the owner may still be using the environment password
        if (!(isOwnerEmail && cleanPassword === ownerPassword)) {
          return NextResponse.json({ error: 'Incorrect email or password.' }, { status: 401 });
        }
      }
      if (row.is_disabled) {
        return NextResponse.json(
          {
            error: 'This admin account is disabled. Ask the owner to switch it back on.',
            code: 'DISABLED',
          },
          { status: 403 }
        );
      }
      return signIn({
        id: row.id,
        email: row.email,
        name: row.name || row.email.split('@')[0],
        sections: row.is_owner ? ['all'] : Array.isArray(row.sections) ? row.sections : [],
        owner: !!row.is_owner,
      });
    }

    // 2) the owner account (environment variables)
    if (isOwnerEmail && cleanPassword === ownerPassword) {
      return signIn({
        email: ownerEmail,
        name: 'Owner',
        sections: ['all'],
        owner: true,
      });
    }

    // 3) the table is there but this email is not in it
    if (row === null && !tableMissing && !isOwnerEmail) {
      return NextResponse.json(
        {
          error:
            'No admin account uses that email. Ask the owner to add you in Admin → Admins (or check the address for a typo).',
          code: 'NO_ADMIN',
        },
        { status: 401 }
      );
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
    admin: {
      id: admin.id || null,
      name: admin.name,
      email: admin.email,
      sections: admin.sections,
      owner: !!admin.owner,
    },
  });
  res.headers.set('Set-Cookie', sessionCookie('ct_admin', token, 60 * 60 * 24 * 7));
  return res;
}
