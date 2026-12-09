export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { adminSession, hashPassword, verifyPassword } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';

const OWNER_EMAIL = () =>
  (process.env.ADMIN_EMAIL || 'ceylontraders379@gmail.com').toLowerCase().trim();

/*
  Every admin — the owner and every account added from the console — changes
  their own password here. The owner's new password is stored as a hash on the
  owner row in `admins`, so it survives a restart and keeps working even after
  the environment password changes.
*/
export async function POST(request) {
  const session = adminSession(request);
  if (!session) {
    return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
  }

  try {
    const body = await request.json();
    const current = String(body.current_password || '');
    const next = String(body.new_password || '');
    const confirm = String(body.confirm_password || '');

    if (!current || !next) {
      return NextResponse.json({ error: 'Fill in every field.' }, { status: 400 });
    }
    if (next.length < 6) {
      return NextResponse.json(
        { error: 'The new password must be at least 6 characters.' },
        { status: 400 }
      );
    }
    if (next !== confirm) {
      return NextResponse.json({ error: 'The two new passwords do not match.' }, { status: 400 });
    }
    if (next === current) {
      return NextResponse.json(
        { error: 'Please pick a password different from the current one.' },
        { status: 400 }
      );
    }

    const email = String(session.email || '').toLowerCase().trim();
    const ownerEmail = OWNER_EMAIL();
    const isOwner = !!session.owner || email === ownerEmail;

    const supabase = getSupabaseAdmin();

    // ---- read the row that holds this admin's password hash ----------
    let row = null;
    let tableMissing = false;
    const read = await supabase
      .from('admins')
      .select('id, email, password_hash, is_owner, sections')
      .eq('email', email)
      .maybeSingle();

    if (read.error) {
      if (read.error.code === '42P01' || /does not exist|schema cache/i.test(read.error.message || '')) {
        tableMissing = true;
      } else {
        throw read.error;
      }
    } else {
      row = read.data || null;
    }

    // ---- check the current password ----------------------------------
    let ok = false;
    if (row?.password_hash) {
      ok = await verifyPassword(current, row.password_hash);
    }
    if (!ok && isOwner) {
      const envPassword = process.env.ADMIN_PASSWORD || 'admin123';
      ok = current === envPassword;
    }
    if (!ok) {
      return NextResponse.json(
        { error: 'That current password is not correct.', code: 'BAD_CURRENT' },
        { status: 401 }
      );
    }

    // ---- save the new one --------------------------------------------
    const password_hash = await hashPassword(next);

    if (row) {
      const { error } = await supabase
        .from('admins')
        .update({ password_hash })
        .eq('id', row.id);
      if (error) throw error;
    } else if (isOwner) {
      // first owner password change: keep a row so the hash is remembered
      const { error } = await supabase.from('admins').insert({
        name: session.name || 'Owner',
        email,
        password_hash,
        sections: ['all'],
        is_owner: true,
      });
      if (error) {
        if (tableMissing) {
          return NextResponse.json(
            {
              error:
                'Run supabase/INSTALL-ALL.sql once so the admins table exists, then try again.',
            },
            { status: 500 }
          );
        }
        throw error;
      }
    } else {
      return NextResponse.json(
        { error: 'Could not find your admin account. Ask the owner for help.' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      message: 'Password changed. Use the new one the next time you sign in.',
    });
  } catch (e) {
    console.error('[admin/password] POST error:', e?.message || e);
    return NextResponse.json({ error: 'Could not change the password.' }, { status: 500 });
  }
}
