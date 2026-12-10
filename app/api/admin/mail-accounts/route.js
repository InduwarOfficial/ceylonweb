export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { adminDenied } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';
import { checkSmtp, sendTestEmail } from '../../../../lib/mailer';
import { validateAccount, MAIL_PURPOSES } from '../../../../lib/mailAccounts';

/*
  ROUND 53 — the mail accounts behind Admin → Email.

    GET     list every account (never the password, only has_pass)
    POST    { action: 'save',  account }         create or update
            { action: 'default', id }            make it the default account
            { action: 'test', id }                log in and send one test email
            { action: 'check', id }               log in only
    DELETE  ?id=...  remove an account
*/

const SECTIONS = ['email', 'all'];

function shape(row) {
  return {
    id: row.id,
    name: row.name || '',
    host: row.host || '',
    port: row.port || 587,
    username: row.username || '',
    has_pass: !!row.password,
    secure: !!row.secure,
    sender_name: row.sender_name || 'CeylonTraders',
    sender_email: row.sender_email || '',
    reply_to: row.reply_to || '',
    is_default: !!row.is_default,
    enabled: row.enabled !== false,
    updated_at: row.updated_at || null,
  };
}

export async function GET(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('mail_accounts')
      .select('*')
      .order('is_default', { ascending: false })
      .order('created_at', { ascending: true });

    if (error) {
      // an older database without the table — the panel simply shows none
      if (/mail_accounts/i.test(error.message || '')) {
        return NextResponse.json({ accounts: [], purposes: MAIL_PURPOSES, ready: false });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({
      accounts: (data || []).map(shape),
      purposes: MAIL_PURPOSES,
      ready: true,
    });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function POST(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;

  const body = await request.json().catch(() => ({}));
  const supabase = getSupabaseAdmin();

  try {
    /* ---------------- log in only ---------------- */
    if (body.action === 'check') {
      const result = await checkSmtp(body.id || null);
      return NextResponse.json(result, { status: result.ok ? 200 : 400 });
    }

    /* ---------------- log in and send one message ---------------- */
    if (body.action === 'test') {
      const row = await loadAccount(supabase, body.id);
      if (!row) return NextResponse.json({ error: 'That account is gone.' }, { status: 404 });
      if (!row.password) {
        return NextResponse.json(
          { error: 'Save a password for this account first.' },
          { status: 400 }
        );
      }
      const result = await sendTestEmail(body.to || row.username || row.sender_email, body.id);
      return NextResponse.json({
        success: true,
        message: `Test email sent — it left through ${row.name}.`,
        to: result.to,
      });
    }

    /* ---------------- make one account the default ---------------- */
    if (body.action === 'default') {
      if (!body.id) return NextResponse.json({ error: 'No account chosen.' }, { status: 400 });
      await supabase.from('mail_accounts').update({ is_default: false }).neq('id', body.id);
      const { error } = await supabase
        .from('mail_accounts')
        .update({ is_default: true, updated_at: new Date().toISOString() })
        .eq('id', body.id);
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true, message: 'Default account updated.' });
    }

    /* ---------------- create or update ---------------- */
    if (body.action === 'save' || !body.action) {
      const input = body.account || body;
      const problem = validateAccount(input);
      if (problem) return NextResponse.json({ error: problem }, { status: 400 });

      const row = {
        name: String(input.name || '').trim().slice(0, 60),
        host: String(input.host || '').trim(),
        port: parseInt(input.port || 587, 10),
        username: String(input.username || '').trim(),
        secure: !!input.secure,
        sender_name: String(input.sender_name || '').trim() || 'CeylonTraders',
        sender_email: String(input.sender_email || '').trim(),
        reply_to: String(input.reply_to || '').trim(),
        enabled: input.enabled !== false,
        updated_at: new Date().toISOString(),
      };

      // a blank password keeps the saved one
      if (input.password && String(input.password).trim()) {
        row.password = String(input.password).trim();
      }

      if (input.is_default) {
        await supabase.from('mail_accounts').update({ is_default: false }).neq('id', input.id || '00000000-0000-0000-0000-000000000000');
        row.is_default = true;
      }

      if (input.id) {
        if (!row.password) delete row.password;
        const { data, error } = await supabase
          .from('mail_accounts')
          .update(row)
          .eq('id', input.id)
          .select('*')
          .single();
        if (error) return NextResponse.json({ error: error.message }, { status: 500 });
        return NextResponse.json({ success: true, account: shape(data), message: 'Account saved.' });
      }

      if (!row.password) {
        return NextResponse.json(
          { error: 'Add the password (for Gmail, the 16 character App Password).' },
          { status: 400 }
        );
      }
      row.is_default = !!input.is_default;

      const { data, error } = await supabase.from('mail_accounts').insert(row).select('*').single();
      if (error) return NextResponse.json({ error: error.message }, { status: 500 });
      return NextResponse.json({ success: true, account: shape(data), message: 'Account added.' });
    }

    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

export async function DELETE(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'No account chosen.' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const row = await loadAccount(supabase, id);
    if (!row) return NextResponse.json({ error: 'That account is gone.' }, { status: 404 });
    if (row.is_default) {
      return NextResponse.json(
        { error: 'This is the default account. Make another account the default first.' },
        { status: 400 }
      );
    }

    const { error } = await supabase.from('mail_accounts').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    // a purpose still pointing at it falls back to the default
    const { data: settings } = await supabase
      .from('site_settings')
      .select('mail_routes')
      .eq('id', 1)
      .maybeSingle();
    const routes = (settings && settings.mail_routes) || null;
    if (routes && typeof routes === 'object') {
      let touched = false;
      const next = { ...routes };
      Object.keys(next).forEach((key) => {
        if (next[key] === id) {
          delete next[key];
          touched = true;
        }
      });
      if (touched) await supabase.from('site_settings').update({ mail_routes: next }).eq('id', 1);
    }

    return NextResponse.json({ success: true, message: 'Account removed.' });
  } catch (err) {
    return NextResponse.json({ error: err.message }, { status: 500 });
  }
}

async function loadAccount(supabase, id) {
  if (!id) return null;
  const { data } = await supabase.from('mail_accounts').select('*').eq('id', id).maybeSingle();
  return data || null;
}
