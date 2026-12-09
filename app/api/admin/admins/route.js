export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { adminSession, hashPassword } from '../../../../lib/auth';
import { SECTION_IDS } from '../../../../lib/adminSections';
import { getSupabaseAdmin } from '../../../../lib/supabase';

const OWNER_EMAIL = () =>
  (process.env.ADMIN_EMAIL || 'ceylontraders379@gmail.com').toLowerCase().trim();

function forbidden() {
  return NextResponse.json(
    { error: 'Only the owner account can manage admins.' },
    { status: 403 }
  );
}

function requiresOwner(request) {
  const session = adminSession(request);
  if (!session) {
    return { error: NextResponse.json({ error: 'Admin login required.' }, { status: 401 }) };
  }
  const owner = session.owner || session.sections.includes('all');
  if (!owner) return { error: forbidden() };
  return { session };
}

function cleanSections(input) {
  const list = Array.isArray(input) ? input : [];
  return [...new Set(list.filter((s) => SECTION_IDS.includes(s) && s !== 'admins'))];
}

export async function GET(request) {
  const guard = requiresOwner(request);
  if (guard.error) return guard.error;

  try {
    const supabase = getSupabaseAdmin();
    let { data, error } = await supabase
      .from('admins')
      .select('id, name, email, sections, is_owner, is_disabled, created_at')
      .order('created_at', { ascending: true });

    // an older database has no is_disabled column yet
    if (error && /is_disabled/i.test(error.message || '')) {
      const retry = await supabase
        .from('admins')
        .select('id, name, email, sections, is_owner, created_at')
        .order('created_at', { ascending: true });
      data = (retry.data || []).map((a) => ({ ...a, is_disabled: false }));
      error = retry.error;
    }

    if (error) {
      // Table not created yet — say so instead of failing silently.
      if (error.code === '42P01' || /does not exist/i.test(error.message || '')) {
        return NextResponse.json({
          admins: [],
          ownerEmail: OWNER_EMAIL(),
          setupRequired: true,
          message: 'Run supabase/admins.sql to enable extra admin accounts.',
        });
      }
      throw error;
    }

    return NextResponse.json({
      admins: (data || []).map((a) => ({
        ...a,
        sections: cleanSections(a.sections),
        is_disabled: !!a.is_disabled,
      })),
      ownerEmail: OWNER_EMAIL(),
    });
  } catch (e) {
    console.error('[admin/admins] GET error:', e);
    return NextResponse.json({ error: 'Could not load admins.' }, { status: 500 });
  }
}

export async function POST(request) {
  const guard = requiresOwner(request);
  if (guard.error) return guard.error;

  try {
    const body = await request.json();
    const name = String(body.name || '').trim();
    const email = String(body.email || '').toLowerCase().trim();
    const password = String(body.password || '');
    const sections = cleanSections(body.sections);

    if (name.length < 2) {
      return NextResponse.json({ error: 'Please enter the admin name.' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json(
        { error: 'The password must be at least 6 characters.' },
        { status: 400 }
      );
    }
    if (!sections.length) {
      return NextResponse.json(
        { error: 'Select at least one section this admin can open.' },
        { status: 400 }
      );
    }
    if (email === OWNER_EMAIL()) {
      return NextResponse.json(
        { error: 'That email belongs to the owner account.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();

    const existing = await supabase.from('admins').select('id').eq('email', email).maybeSingle();
    if (existing.error && existing.error.code !== '42P01') {
      if (/does not exist/i.test(existing.error.message || '')) {
        return NextResponse.json({ error: 'Run supabase/admins.sql first.' }, { status: 500 });
      }
    }
    if (existing.data) {
      return NextResponse.json(
        { error: 'An admin with that email already exists.' },
        { status: 409 }
      );
    }

    const password_hash = await hashPassword(password);
    const { data, error } = await supabase
      .from('admins')
      .insert({ name, email, password_hash, sections, is_owner: false })
      .select('id, name, email, sections, is_owner, created_at')
      .single();

    if (error) {
      if (/does not exist/i.test(error.message || '')) {
        return NextResponse.json({ error: 'Run supabase/admins.sql first.' }, { status: 500 });
      }
      throw error;
    }

    return NextResponse.json({
      success: true,
      admin: { ...data, sections: cleanSections(data.sections) },
      message: `${name} can now sign in at /admin/login with ${email} and open ${
        sections.length
      } section${sections.length > 1 ? 's' : ''}.`,
    });
  } catch (e) {
    console.error('[admin/admins] POST error:', e);
    return NextResponse.json({ error: 'Could not add that admin.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const guard = requiresOwner(request);
  if (guard.error) return guard.error;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id.' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const { data: row } = await supabase
      .from('admins')
      .select('id, email, is_owner')
      .eq('id', id)
      .maybeSingle();

    if (!row) return NextResponse.json({ error: 'Admin not found.' }, { status: 404 });
    if (row.is_owner || row.email === OWNER_EMAIL()) {
      return NextResponse.json({ error: 'The owner account cannot be deleted.' }, { status: 400 });
    }

    const { error } = await supabase.from('admins').delete().eq('id', id);
    if (error) throw error;

    return NextResponse.json({ success: true, message: 'Admin removed.' });
  } catch (e) {
    console.error('[admin/admins] DELETE error:', e);
    return NextResponse.json({ error: 'Could not remove that admin.' }, { status: 500 });
  }
}

/*
  PATCH — the owner's two levers over another admin (R53):
    { action: 'disable' | 'enable', id }          → switch the account off/on
    { action: 'password', id, password }          → set a new password for them

  There is no delete any more: a disabled admin keeps their history and can be
  switched back on at any time.
*/
export async function PATCH(request) {
  const guard = requiresOwner(request);
  if (guard.error) return guard.error;

  try {
    const body = await request.json();
    const action = String(body.action || '');
    const id = String(body.id || '');
    if (!id) return NextResponse.json({ error: 'Missing admin.' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const { data: row } = await supabase
      .from('admins')
      .select('id, name, email, is_owner, is_disabled')
      .eq('id', id)
      .maybeSingle();

    if (!row) return NextResponse.json({ error: 'Admin not found.' }, { status: 404 });

    // the owner account must never be locked out by itself
    if (action === 'disable' && (row.is_owner || row.email === OWNER_EMAIL())) {
      return NextResponse.json(
        { error: 'The owner account cannot be disabled.' },
        { status: 400 }
      );
    }

    if (action === 'disable' || action === 'enable') {
      const { error } = await supabase
        .from('admins')
        .update({ is_disabled: action === 'disable' })
        .eq('id', id);

      if (error) {
        if (/is_disabled/i.test(error.message || '')) {
          return NextResponse.json(
            { error: 'Run supabase/INSTALL-ALL.sql once to add the disabled switch.' },
            { status: 500 }
          );
        }
        throw error;
      }

      return NextResponse.json({
        success: true,
        is_disabled: action === 'disable',
        message:
          action === 'disable'
            ? `${row.name || row.email} is disabled — they can no longer sign in.`
            : `${row.name || row.email} can sign in again.`,
      });
    }

    if (action === 'password') {
      const password = String(body.password || '');
      if (password.length < 6) {
        return NextResponse.json(
          { error: 'The password must be at least 6 characters.' },
          { status: 400 }
        );
      }

      const password_hash = await hashPassword(password);
      const { error } = await supabase
        .from('admins')
        .update({ password_hash })
        .eq('id', id);
      if (error) throw error;

      return NextResponse.json({
        success: true,
        message: `New password saved for ${row.name || row.email}. Send it to them — it is not shown again.`,
      });
    }

    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (e) {
    console.error('[admin/admins] PATCH error:', e?.message || e);
    return NextResponse.json({ error: 'Could not update that admin.' }, { status: 500 });
  }
}
