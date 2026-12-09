export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { adminDenied } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';
import { sendSignalEmail } from '../../../../lib/mailer';
import {
  composeSignal,
  composeSignalHtml,
  normaliseAudience,
  normaliseDirection,
  SIGNALS_SETUP_SQL,
} from '../../../../lib/signals';

const SECTIONS = ['signals'];

const META =
  'id, currency, direction, entry_price, take_profit_1, take_profit_2, take_profit_3, stop_loss, audience, subject, email_thread_id, send_count, last_sent_at, created_at, updated_at';

const SETUP_NOTE = 'Signals are not set up yet — run supabase/INSTALL-ALL.sql once.';

const isMissing = (e) =>
  e &&
  (e.code === '42P01' ||
    e.code === 'PGRST204' ||
    e.code === 'PGRST205' ||
    /does not exist|schema cache|could not find the table/i.test(e.message || ''));

// Which Supabase project the live site is actually talking to — the admin can
// compare it with the project open in the Supabase dashboard when the table
// seems to be missing.
function projectHost() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  return url.replace(/^https?:\/\//, '').replace(/\/.*$/, '') || 'not configured';
}

const setupPayload = () => ({
  setupRequired: true,
  setupSql: SIGNALS_SETUP_SQL,
  projectHost: projectHost(),
  message: SETUP_NOTE,
});

const took = (mail) => {
  const ms = Number(mail?.ms) || 0;
  if (!ms) return '';
  return ms < 1000 ? ` in ${ms} ms` : ` in ${(ms / 1000).toFixed(1)}s`;
};

function readForm(body = {}) {
  return {
    currency: String(body.currency || '').trim().toUpperCase().slice(0, 24),
    direction: normaliseDirection(body.direction),
    entry_price: String(body.entry_price || '').trim().slice(0, 40),
    take_profit_1: String(body.take_profit_1 || '').trim().slice(0, 40),
    take_profit_2: String(body.take_profit_2 || '').trim().slice(0, 40),
    take_profit_3: String(body.take_profit_3 || '').trim().slice(0, 40),
    stop_loss: String(body.stop_loss || '').trim().slice(0, 40),
    audience: normaliseAudience(body.audience),
  };
}

// Which member addresses does this audience reach?
async function recipientsFor(supabase, audience) {
  const types = audience === 'both' ? ['new', 'existing'] : [audience];
  const { data, error } = await supabase
    .from('members')
    .select('email, member_type')
    .in('member_type', types)
    .eq('is_enabled', true);

  if (error) throw error;
  const list = (data || [])
    .map((m) => String(m.email || '').trim())
    .filter((email) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
  return Array.from(new Set(list));
}

// GET — every saved signal, newest first.
export async function GET(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('signals')
      .select(META)
      .order('created_at', { ascending: false });

    if (error) {
      if (isMissing(error)) return NextResponse.json({ signals: [], ...setupPayload() });
      throw error;
    }
    return NextResponse.json({ signals: data || [] });
  } catch (e) {
    console.error('[admin/signals] GET error:', e);
    return NextResponse.json({ error: 'Could not load the saved signals.' }, { status: 500 });
  }
}

// POST — save a brand new signal and email it once.
export async function POST(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;

  try {
    const body = await request.json();
    const form = readForm(body);
    if (!form.currency) {
      return NextResponse.json({ error: 'Which currency? e.g. GOLD, EURUSD.' }, { status: 400 });
    }
    if (!form.entry_price && !form.stop_loss) {
      return NextResponse.json(
        { error: 'Add at least the entry price and the stop loss.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const built = composeSignal(form);

    const { data: saved, error } = await supabase
      .from('signals')
      .insert({ ...form, subject: built.subject })
      .select(META)
      .single();

    // The table may not exist yet. The email matters more than the history
    // row, so we send it anyway and tell the admin how to switch saving on.
    const notSetUp = !!error && isMissing(error);
    if (error && !notSetUp) throw error;

    // who gets it?
    const test = !!body.test;
    let recipients = [];
    if (test) {
      const { data: settings } = await supabase
        .from('site_settings')
        .select('admin_email')
        .eq('id', 1)
        .maybeSingle();
      const adminEmail = String(settings?.admin_email || '').trim();
      recipients = adminEmail ? [adminEmail] : [];
    } else {
      recipients = await recipientsFor(supabase, form.audience);
    }

    let mail = { sent: false, reason: 'No recipients.' };
    if (recipients.length) {
      const html = composeSignalHtml(form);
      mail = await sendSignalEmail({
        recipients,
        subject: built.subject,
        text: built.text,
        html,
      });
    }

    if (mail.sent && notSetUp) {
      return NextResponse.json({
        success: true,
        sent: mail.delivered,
        failed: mail.failed || 0,
        ...setupPayload(),
        message: test
          ? `Test signal sent to you (${mail.delivered} address)${took(mail)}.`
          : `Signal emailed to ${mail.delivered} member${
              mail.delivered === 1 ? '' : 's'
            }${took(mail)}.`,
      });
    }

    if (mail.sent) {
      const { data: updated } = await supabase
        .from('signals')
        .update({
          send_count: 1,
          last_sent_at: new Date().toISOString(),
          // the id the updates will hang off, so the inbox keeps one thread
          email_thread_id: `<signal-${saved.id}@ceylontraders>`,
        })
        .eq('id', saved.id)
        .select(META)
        .single();

      return NextResponse.json({
        success: true,
        signal: updated || saved,
        sent: mail.delivered,
        failed: mail.failed || 0,
        message: test
          ? `Test signal sent to you (${mail.delivered} address)${took(mail)}.`
          : `Signal saved and emailed to ${mail.delivered} member${
              mail.delivered === 1 ? '' : 's'
            }${took(mail)}.`,
      });
    }

    return NextResponse.json({
      success: true,
      signal: saved,
      sent: 0,
      ...(notSetUp ? setupPayload() : {}),
      warning: mail.reason || 'The signal was saved, but the email did not go out.',
      message: notSetUp
        ? 'Signal not saved — run the setup SQL, then send again.'
        : 'Signal saved — the email did not go out yet.',
    });
  } catch (e) {
    console.error('[admin/signals] POST error:', e);
    return NextResponse.json({ error: 'Could not send that signal.' }, { status: 500 });
  }
}

// PUT — save the edits. When `resend` is true the change is emailed again,
// as a reply to the original message so it lands in the same thread.
export async function PUT(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;

  try {
    const body = await request.json();
    const id = String(body.id || '').trim();
    if (!id) return NextResponse.json({ error: 'Which signal?' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const { data: existing, error: readError } = await supabase
      .from('signals')
      .select(META)
      .eq('id', id)
      .maybeSingle();

    if (readError) {
      if (isMissing(readError)) {
        return NextResponse.json({ error: SETUP_NOTE, ...setupPayload() }, { status: 500 });
      }
      throw readError;
    }
    if (!existing) return NextResponse.json({ error: 'That signal is gone.' }, { status: 404 });

    const form = readForm({ ...existing, ...body });
    const built = composeSignal(form);

    const { data: saved, error } = await supabase
      .from('signals')
      .update({
        ...form,
        subject: built.subject,
        updated_at: new Date().toISOString(),
      })
      .eq('id', id)
      .select(META)
      .single();

    if (error) throw error;

    if (!body.resend) {
      return NextResponse.json({ success: true, signal: saved, message: 'Signal updated.' });
    }

    // ---- send the update as a reply in the same thread ----
    const test = !!body.test;
    const recipients = test
      ? await (async () => {
          const { data: settings } = await supabase
            .from('site_settings')
            .select('admin_email')
            .eq('id', 1)
            .maybeSingle();
          const adminEmail = String(settings?.admin_email || '').trim();
          return adminEmail ? [adminEmail] : [];
        })()
      : await recipientsFor(supabase, form.audience);

    const threadId = existing.email_thread_id || `<signal-${existing.id}@ceylontraders>`;

    if (!recipients.length) {
      return NextResponse.json({
        success: true,
        signal: saved,
        sent: 0,
        warning: 'No members match that audience yet.',
        message: 'Signal updated — no member matched that audience.',
      });
    }

    const mail = await sendSignalEmail({
      recipients,
      subject: `Re: ${built.subject}`,
      text: built.text,
      html: composeSignalHtml(form),
      inReplyTo: threadId,
      references: threadId,
    });

    if (!mail.sent) {
      return NextResponse.json({
        success: true,
        signal: saved,
        sent: 0,
        warning: mail.reason || 'The update was saved, but the email did not go out.',
        message: 'Signal updated — the email did not go out.',
      });
    }

    const { data: after } = await supabase
      .from('signals')
      .update({
        send_count: (Number(existing.send_count) || 0) + 1,
        last_sent_at: new Date().toISOString(),
        email_thread_id: threadId,
      })
      .eq('id', id)
      .select(META)
      .single();

    return NextResponse.json({
      success: true,
      signal: after || saved,
      sent: mail.delivered,
      message: test
        ? `Test update sent to you${took(mail)}.`
        : `Update sent as a reply to ${mail.delivered} member${
            mail.delivered === 1 ? '' : 's'
          }${took(mail)}.`,
    });
  } catch (e) {
    console.error('[admin/signals] PUT error:', e);
    return NextResponse.json({ error: 'Could not update that signal.' }, { status: 500 });
  }
}

// DELETE — forget a saved signal (already delivered emails stay in inboxes).
export async function DELETE(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;

  try {
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Which signal?' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('signals').delete().eq('id', id);
    if (error) {
      if (isMissing(error)) return NextResponse.json({ error: SETUP_NOTE }, { status: 500 });
      throw error;
    }
    return NextResponse.json({ success: true, message: 'Signal removed.' });
  } catch (e) {
    console.error('[admin/signals] DELETE error:', e);
    return NextResponse.json({ error: 'Could not remove that signal.' }, { status: 500 });
  }
}
