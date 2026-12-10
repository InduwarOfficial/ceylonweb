import nodemailer from 'nodemailer';
import { getSupabaseAdmin } from './supabase';
import { fromAddress, replyToAddress, transportAuth, transportPort } from './mailFrom';
import { pickAccountFor, accountToConfig } from './mailAccounts';

const DEFAULT_ADMIN_EMAIL = 'ceylontraders379@gmail.com';

const EMAIL_RE = /^[^\s@,]+@[^\s@,]+\.[^\s@,]+$/;

// "a@x.com, b@y.com" -> ['a@x.com', 'b@y.com']
export function splitRecipients(value) {
  return String(value || '')
    .split(/[,;\s]+/)
    .map((v) => v.trim())
    .filter((v) => v && EMAIL_RE.test(v));
}


// SMTP settings come from the database (Admin Panel -> Email), then from env
async function getSmtpConfig() {
  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase.from('site_settings').select('*').eq('id', 1).single();
    if (data && data.smtp_host) return data;
    if (data && !data.admin_email) {
      return { ...data, admin_email: DEFAULT_ADMIN_EMAIL };
    }
  } catch (e) {
    console.error('SMTP settings load error:', e.message);
  }
  if (process.env.SMTP_HOST) {
    return {
      smtp_host: process.env.SMTP_HOST,
      smtp_port: parseInt(process.env.SMTP_PORT || '587', 10),
      smtp_user: process.env.SMTP_USER || '',
      smtp_pass: process.env.SMTP_PASS || '',
      smtp_from: process.env.SMTP_FROM || process.env.SMTP_USER || '',
      smtp_secure: process.env.SMTP_SECURE === 'true',
      admin_email: process.env.ADMIN_NOTIFY_EMAIL || DEFAULT_ADMIN_EMAIL,
    };
  }
  return null;
}

function buildTransport(config, options = {}) {
  const { port, secure } = transportPort(config);
  const auth = transportAuth(config);
  return nodemailer.createTransport({
    host: String(config.smtp_host || '').trim(),
    port,
    secure,
    auth: auth.user ? { user: auth.user, pass: auth.pass } : undefined,
    // A broadcast sends several messages back to back: keep the SMTP
    // connections open and reuse them instead of logging in each time.
    pool: options.pool !== false,
    maxConnections: options.maxConnections || 5,
    maxMessages: 200,
    connectionTimeout: 15000,
    greetingTimeout: 10000,
    socketTimeout: 30000,
  });
}

// ------------------------------------------------------------------
// ROUND 53 — which mailbox sends this kind of email?
//   purpose route in site_settings.mail_routes -> that mail_accounts row
//   otherwise the account marked default -> otherwise the main SMTP below
// ------------------------------------------------------------------
async function smtpConfigFor(purpose) {
  const base = await getSmtpConfig();
  try {
    const supabase = getSupabaseAdmin();
    const { data: accounts, error } = await supabase
      .from('mail_accounts')
      .select('*')
      .eq('enabled', true);

    // no table yet (older database) — carry on with the main settings
    if (error || !accounts || !accounts.length) return base;

    const routes = (base && base.mail_routes) || {};
    const chosen = pickAccountFor(purpose, accounts, routes);
    if (!chosen) return base;
    return accountToConfig(chosen, base || {});
  } catch (e) {
    console.error('[CeylonTraders] mail account lookup failed:', e.message);
    return base;
  }
}

// one specific mail_accounts row, by id
export async function smtpConfigById(accountId) {
  const base = await getSmtpConfig();
  if (!accountId) return base;
  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase.from('mail_accounts').select('*').eq('id', accountId).maybeSingle();
    if (!data) return base;
    return accountToConfig(data, base || {});
  } catch {
    return base;
  }
}
// Turns raw SMTP failures into something a human can act on
function friendlySmtpError(err) {
  const code = err && (err.code || '');
  const msg = String((err && err.message) || '');

  const detail = msg ? ` (server said: ${msg.split('\n')[0].slice(0, 180)})` : '';

  // 534 / 5.7.9 = "go and make an app password", 535 = wrong password
  if (msg.includes('5.7.9') || msg.includes('Application-specific password') || msg.includes('application-specific')) {
    return new Error(
      'This Google account needs an App Password. Turn on 2-Step Verification, then Google Account → Security → App passwords → create one for “Mail”, and paste the 16 characters here.' +
        detail
    );
  }
  if (code === 'EAUTH' || msg.includes('535') || msg.includes('Invalid login') || msg.includes('Username and Password not accepted')) {
    return new Error(
      'Gmail rejected the login. The address is fine — the password must be a 16-character App Password, not your normal Gmail password. Turn on 2-Step Verification first, then create one under Google Account → Security → App passwords.' +
        detail
    );
  }
  if (code === 'EENVELOPE') {
    return new Error('The From or To email address was rejected by the server. Check the From address.');
  }
  if (code === 'ETIMEDOUT' || code === 'ESOCKET' || code === 'ECONNECTION' || code === 'EDNS') {
    return new Error(
      'Could not reach the SMTP server. Check the host and port (smtp.gmail.com with port 587, or port 465 with "secure connection" ticked).'
    );
  }
  if (msg.includes('self signed') || msg.includes('certificate')) {
    return new Error('The server certificate could not be verified. Try port 465 with "secure connection" ticked.');
  }
  return new Error(`Email could not be sent: ${msg || 'unknown SMTP error'}`);
}

// Which address should receive a given kind of notification?
//   approvals   -> approval_email  -> admin_email
//   livechat    -> livechat_email  -> admin_email
//   contact     -> contact_email   -> admin_email
// Every field accepts a comma/semicolon separated list.
async function inboxFor(kind) {
  let data = null;
  try {
    const supabase = getSupabaseAdmin();
    const res = await supabase.from('site_settings').select('*').eq('id', 1).single();
    data = res.data || null;
  } catch (e) {
    console.error('[CeylonTraders] settings load failed:', e.message);
  }
  const pick =
    kind === 'approvals'
      ? data?.approval_email
      : kind === 'livechat'
        ? data?.livechat_email
        : data?.contact_email;
  const fallback = data?.admin_email || process.env.CONTACT_NOTIFY_EMAIL || DEFAULT_ADMIN_EMAIL;
  const list = splitRecipients(pick);
  return list.length ? list : splitRecipients(fallback);
}

// Notify the admin that a member's platform ID needs approval
export async function sendAdminNotification({ name, email, platform, platformId }) {
  const config = await smtpConfigFor('approvals');
  const recipients = await inboxFor('approvals');
  const notifyEmail = recipients.join(', ');

  if (!config || !config.smtp_host) {
    console.log('[CeylonTraders] SMTP not configured - admin email skipped:', {
      name,
      email,
      platform,
      platformId,
    });
    return {
      sent: false,
      reason: 'SMTP is not configured. Add your SMTP settings in Admin -> Email.',
    };
  }

  const transporter = buildTransport(config);
  try {
    await transporter.verify();
  } catch (err) {
    console.error('[CeylonTraders] SMTP verify failed:', friendlySmtpError(err).message);
    return { sent: false, reason: friendlySmtpError(err).message };
  }

  const subject = 'Waiting To Approve Id Access CeylonTraders';
  const text = `Waiting To Approve Id Access CeylonTraders

Name- ${name}
Email- ${email}
Platform- ${platform}
Id- ${platformId}

---
Review this request in the CeylonTraders Admin Panel, Approve section.`;

  const row = (label, value, last = false) => `
    <tr>
      <td style="padding:11px 14px;color:#6e6e73;font-size:13px;border-bottom:${
        last ? 'none' : '1px solid #e8e8ed'
      };width:110px">${label}</td>
      <td style="padding:11px 14px;color:#1d1d1f;font-size:13px;font-weight:600;border-bottom:${
        last ? 'none' : '1px solid #e8e8ed'
      }">${value}</td>
    </tr>`;

  const html = `
  <div style="background:#f5f5f7;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
    <div style="max-width:540px;margin:0 auto;background:#ffffff;border:1px solid #e8e8ed;border-radius:18px;overflow:hidden">
      <div style="background:#1d1d1f;padding:26px 28px">
        <div style="color:#ffffff;font-size:17px;font-weight:600;letter-spacing:-.02em">Waiting To Approve Id Access CeylonTraders</div>
        <div style="color:#86868b;font-size:12px;margin-top:4px">CeylonTraders &middot; Admin notification</div>
      </div>
      <table style="width:100%;border-collapse:collapse">
        ${row('Name', name)}
        ${row('Email', email)}
        ${row('Platform', platform)}
        ${row('Id', platformId, true)}
      </table>
      <div style="padding:20px 28px 26px;border-top:1px solid #e8e8ed">
        <a href="https://ceylontraders.vercel.app/admin" style="display:inline-block;background:#1d1d1f;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:980px;font-size:13px;font-weight:500">Open Approve section</a>
        <p style="color:#86868b;font-size:11.5px;line-height:1.6;margin:16px 0 0">You are receiving this because a member registered with a platform ID that is not in your verified list.</p>
      </div>
    </div>
  </div>`;

  await transporter.sendMail({
    from: fromAddress(config),
    to: recipients,
    subject,
    text,
    html,
  });

  return { sent: true, to: notifyEmail };
}

// Send a test email from the Admin Panel
export async function sendTestEmail(to, accountId) {
  // a test can be aimed at one mailbox from the panel, or follow the test route
  const config = accountId ? await smtpConfigById(accountId) : await smtpConfigFor('test');
  if (!config || !config.smtp_host) {
    throw new Error('No SMTP settings found. Add the host, port, user and password first.');
  }
  const transporter = buildTransport(config);
  try {
    await transporter.verify();
  } catch (err) {
    throw friendlySmtpError(err);
  }
  try {
    await transporter.sendMail({
      from: fromAddress(config),
      to: to || config.admin_email || DEFAULT_ADMIN_EMAIL,
      subject: `CeylonTraders — SMTP test (${config.account_name || 'main account'})`,
    text: 'This is a test email from CeylonTraders. Your email settings are working correctly.',
      html:
        '<p style="font-family:-apple-system,Helvetica,Arial,sans-serif;font-size:14px;color:#1d1d1f">This is a test email from <b>CeylonTraders</b>. Your email settings are working correctly.</p>',
    });
  } catch (err) {
    throw friendlySmtpError(err);
  }
  return { sent: true, to: to || config.admin_email || DEFAULT_ADMIN_EMAIL };
}

// ------------------------------------------------------------------
// Live chat: tell the admin (or the dedicated live-chat inbox) that a
// visitor is waiting, with their name, email and reason.
// ------------------------------------------------------------------
export async function sendLiveChatNotification({ name, email, reason, sessionId }) {
  const config = await smtpConfigFor('livechat');

  const recipients = await inboxFor('livechat');
  const notifyEmail = recipients.join(', ');

  if (!config || !config.smtp_host) {
    console.log('[CeylonTraders] SMTP not configured - live chat email skipped:', {
      name,
      email,
      reason,
    });
    return { sent: false, reason: 'SMTP is not configured.' };
  }

  const transporter = buildTransport(config);
  try {
    await transporter.verify();
  } catch (err) {
    console.error('[CeylonTraders] SMTP verify failed:', friendlySmtpError(err).message);
    return { sent: false, reason: friendlySmtpError(err).message };
  }

  const safe = (v) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const row = (label, value, last = false) => `
    <tr>
      <td style="padding:11px 14px;color:#6e6e73;font-size:13px;border-bottom:${
        last ? 'none' : '1px solid #e8e8ed'
      };width:110px;vertical-align:top">${label}</td>
      <td style="padding:11px 14px;color:#1d1d1f;font-size:13px;font-weight:600;border-bottom:${
        last ? 'none' : '1px solid #e8e8ed'
      };white-space:pre-wrap">${safe(value)}</td>
    </tr>`;

  const subject = 'New Live Chat Request CeylonTraders';
  const text = `New Live Chat Request CeylonTraders

Name- ${name}
Email- ${email}
Reason- ${reason}

---
Reply to this visitor from the CeylonTraders Admin Panel -> Live Chats section.`;

  const html = `
  <div style="background:#f5f5f7;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
    <div style="max-width:540px;margin:0 auto;background:#ffffff;border:1px solid #e8e8ed;border-radius:18px;overflow:hidden">
      <div style="background:#1d1d1f;padding:26px 28px">
        <div style="color:#ffffff;font-size:17px;font-weight:600;letter-spacing:-.02em">New Live Chat Request</div>
        <div style="color:#86868b;font-size:12px;margin-top:4px">CeylonTraders &middot; A visitor is waiting for you</div>
      </div>
      <table style="width:100%;border-collapse:collapse">
        ${row('Name', name)}
        ${row('Email', email)}
        ${row('Reason', reason, true)}
      </table>
      <div style="padding:20px 28px 26px;border-top:1px solid #e8e8ed">
        <a href="https://ceylontraders.vercel.app/admin" style="display:inline-block;background:#1d1d1f;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:980px;font-size:13px;font-weight:500">Open Live Chats</a>
        <p style="color:#86868b;font-size:11.5px;line-height:1.6;margin:16px 0 0">Session ${safe(
          sessionId
        )} — reply from Admin Panel &rarr; Live Chats. Closing the chat ends it for the visitor.</p>
      </div>
    </div>
  </div>`;

  try {
    await transporter.sendMail({
      from: fromAddress(config),
      to: recipients,
      subject,
      text,
      html,
    });
    return { sent: true, to: notifyEmail };
  } catch (err) {
    console.error('[CeylonTraders] live chat email failed:', friendlySmtpError(err).message);
    return { sent: false, reason: friendlySmtpError(err).message };
  }
}

// Contact page message → the address the admin chose in Admin → Email
// ("Contact form notifications"), falling back to the main notification inbox.
export async function sendContactNotification({ name, email, subject, message }) {
  const config = await smtpConfigFor('contact');

  let notifyEmail = '';
  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .single();
    notifyEmail = (data && (data.contact_email || data.admin_email)) || '';
  } catch (e) {
    console.error('[CeylonTraders] contact settings load failed:', e.message);
  }

  const recipients = splitRecipients(notifyEmail);
  if (!recipients.length) recipients.push(...splitRecipients(config && config.admin_email));
  if (!recipients.length) recipients.push(DEFAULT_ADMIN_EMAIL);
  const deliverTo = recipients.join(', ');

  if (!config || !config.smtp_host) {
    console.log('[CeylonTraders] SMTP not configured - contact email skipped:', { name, email });
    return { sent: false, reason: 'SMTP is not configured.', to: notifyEmail };
  }

  const transporter = buildTransport(config);
  try {
    await transporter.verify();
  } catch (err) {
    console.error('[CeylonTraders] SMTP verify failed:', friendlySmtpError(err).message);
    return { sent: false, reason: friendlySmtpError(err).message, to: notifyEmail };
  }

  const safe = (v) =>
    String(v ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;');

  const mailSubject = `New Contact Message CeylonTraders${
    subject ? ` — ${String(subject).slice(0, 60)}` : ''
  }`;

  const block = (label, value, extra = '') => `
        <tr>
          <td style="padding:0">
            <div style="padding:15px 24px;${extra}">
              <div style="font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#8e8e93">${label}</div>
              <div style="margin-top:6px;font-size:14px;line-height:1.5;font-weight:600;color:#1d1d1f;word-break:break-word;white-space:pre-wrap">${value}</div>
            </div>
          </td>
        </tr>`;

  const text = `New Contact Message — CeylonTraders

Name: ${name}
Email: ${email}
Subject: ${subject || '(none)'}

Message:
${message}

---
Reply directly to this email to answer ${name}.
Delivered to: ${deliverTo}`;

  const html = `
  <div style="background:#f5f5f7;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e8e8ed;border-radius:18px;overflow:hidden">

      <div style="background:#1d1d1f;padding:24px">
        <div style="color:#ffffff;font-size:17px;font-weight:600;letter-spacing:-.02em">New contact message</div>
        <div style="color:#86868b;font-size:12px;margin-top:4px">CeylonTraders &middot; sent from the contact page</div>
      </div>

      <table style="width:100%;border-collapse:collapse">
        ${block('Name', safe(name), 'border-bottom:1px solid #ececf0')}
        ${block(
          'Email',
          `<a href="mailto:${safe(email)}" style="color:#1d1d1f;text-decoration:none">${safe(email)}</a>`,
          'border-bottom:1px solid #ececf0'
        )}
        ${block('Subject', safe(subject || '—'), 'border-bottom:1px solid #ececf0')}
        <tr>
          <td style="padding:0">
            <div style="padding:15px 24px;background:#fafafb">
              <div style="font-size:10px;font-weight:700;letter-spacing:.14em;text-transform:uppercase;color:#8e8e93">Message</div>
              <div style="margin-top:9px;font-size:14px;line-height:1.62;font-weight:400;color:#1d1d1f;white-space:pre-wrap;word-break:break-word">${safe(
                message
              )}</div>
            </div>
          </td>
        </tr>
      </table>

      <div style="padding:20px 24px 24px;border-top:1px solid #e8e8ed">
        <a href="mailto:${safe(email)}?subject=${encodeURIComponent(
          `Re: ${subject || 'Your message to CeylonTraders'}`
        )}" style="display:inline-block;background:#1d1d1f;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:980px;font-size:13px;font-weight:600">Reply to ${safe(
          name
        )}</a>
        <p style="color:#86868b;font-size:11.5px;line-height:1.6;margin:16px 0 0">
          Delivered to ${safe(deliverTo)} — change this in Admin &rarr; Email &rarr; Contact messages email.<br />
          Every message is also stored in Admin &rarr; Messages.
        </p>
      </div>
    </div>
  </div>`;

  try {
    await transporter.sendMail({
      from: fromAddress(config),
      to: recipients,
      replyTo: email,
      subject: mailSubject.slice(0, 140),
      text,
      html,
    });
    return { sent: true, to: deliverTo };
  } catch (err) {
    console.error('[CeylonTraders] contact email failed:', friendlySmtpError(err).message);
    return { sent: false, reason: friendlySmtpError(err).message, to: notifyEmail };
  }
}

// ------------------------------------------------------------------
// Signals — one email per broadcast, sent as fast as SMTP allows.
//
//   * recipients are blind-copied in batches of 90 (one SMTP message can
//     carry up to 100), so 500 members cost 6 messages instead of 14
//   * the batches go out in parallel over a pooled connection (4 at a time)
//   * the old verify() round-trip before every send is gone — the first
//     sendMail already proves the login, so we are not paying for it twice
//
// When a saved signal is edited the next email goes out as a reply to the
// first one (In-Reply-To / References), so the story sits in one thread.
// ------------------------------------------------------------------
const SIGNAL_CHUNK = 90; // recipients per SMTP message (Gmail allows 100)
const SIGNAL_PARALLEL = 4; // batches in flight at once

function chunk(list, size) {
  const out = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

export async function sendSignalEmail({
  recipients = [],
  subject,
  text,
  html,
  inReplyTo = '',
  references = '',
}) {
  const started = Date.now();

  const config = await smtpConfigFor('signals');
  if (!config || !config.smtp_host) {
    return { sent: false, reason: 'SMTP is not configured. Add your SMTP settings in Admin → Email.' };
  }

  const list = Array.from(
    new Set(recipients.map((e) => String(e || '').trim()).filter((e) => EMAIL_RE.test(e)))
  );
  if (!list.length) return { sent: false, reason: 'No members match that audience yet.' };

  const transporter = buildTransport(config, { maxConnections: SIGNAL_PARALLEL });
  const from = fromAddress(config);
  const inbox = splitRecipients(config.admin_email)[0] || DEFAULT_ADMIN_EMAIL;

  const batches = chunk(list, SIGNAL_CHUNK);
  const results = new Array(batches.length).fill(null);

  // a tiny worker pool: 4 batches in flight, no more
  let cursor = 0;
  const worker = async () => {
    while (cursor < batches.length) {
      const index = cursor++;
      const batch = batches[index];
      try {
        await transporter.sendMail({
          from,
          to: inbox,
          bcc: batch,
          subject,
          text,
          html,
          ...(inReplyTo ? { inReplyTo, references: references || inReplyTo } : {}),
        });
        results[index] = { ok: true, count: batch.length };
      } catch (err) {
        const reason = friendlySmtpError(err).message;
        console.error('[CeylonTraders] signal email failed:', reason);
        results[index] = { ok: false, count: batch.length, reason };
      }
    }
  };

  await Promise.all(
    Array.from({ length: Math.min(SIGNAL_PARALLEL, batches.length) }, () => worker())
  );

  try {
    transporter.close();
  } catch {
    /* already closed */
  }

  const delivered = results.filter((r) => r?.ok).reduce((n, r) => n + r.count, 0);
  const failedRows = results.filter((r) => r && !r.ok);

  if (!delivered) {
    return { sent: false, reason: failedRows[0]?.reason || 'The email could not be sent.' };
  }

  return {
    sent: true,
    delivered,
    failed: failedRows.reduce((n, r) => n + r.count, 0),
    to: delivered,
    messages: batches.length,
    ms: Date.now() - started,
  };
}

/* ==========================================================================
   ROUND 53 — two new emails

   1. Quick share:   a member presses "Click Now" under Do You Want Quickly
                     Share? and the admin's inbox gets one alert so the
                     analysis can be approved straight away.
   2. Verification:  the six digit code a member types into the dashboard to
                     confirm the email address they registered with.
   ========================================================================== */

function shell(title, subtitle, rows, footerNote, button) {
  const row = (label, value) => `
    <tr>
      <td style="padding:11px 14px;color:#6e6e73;font-size:13px;border-bottom:1px solid #e8e8ed;width:120px">${label}</td>
      <td style="padding:11px 14px;color:#1d1d1f;font-size:13px;font-weight:600;border-bottom:1px solid #e8e8ed">${value}</td>
    </tr>`;

  return `
  <div style="background:#f5f5f7;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
    <div style="max-width:560px;margin:0 auto;background:#ffffff;border:1px solid #e8e8ed;border-radius:18px;overflow:hidden">
      <div style="background:#1d1d1f;padding:26px 28px">
        <div style="color:#ffffff;font-size:17px;font-weight:600;letter-spacing:-.02em">${title}</div>
        <div style="color:#86868b;font-size:12px;margin-top:4px">${subtitle}</div>
      </div>
      <table style="width:100%;border-collapse:collapse">${rows.map(([l, v]) => row(l, v)).join('')}</table>
      <div style="padding:22px 28px 26px;border-top:1px solid #e8e8ed">
        ${
          button
            ? `<a href="${button.href}" style="display:inline-block;background:#1d1d1f;color:#ffffff;text-decoration:none;padding:11px 22px;border-radius:980px;font-size:13px;font-weight:500">${button.label}</a>`
            : ''
        }
        <p style="color:#86868b;font-size:11.5px;line-height:1.6;margin:16px 0 0">${footerNote}</p>
      </div>
    </div>
  </div>`;
}

// which inbox gets the quick-share alerts
async function quickShareInbox() {
  let data = null;
  try {
    const supabase = getSupabaseAdmin();
    const res = await supabase.from('site_settings').select('*').eq('id', 1).single();
    data = res.data || null;
  } catch (e) {
    console.error('[CeylonTraders] settings load failed:', e.message);
  }
  if (data && data.quick_share_enabled === false) return { skipped: true, data };
  const list = splitRecipients(data?.quick_share_email);
  const fallback = splitRecipients(
    data?.approval_email || data?.admin_email || process.env.CONTACT_NOTIFY_EMAIL || DEFAULT_ADMIN_EMAIL
  );
  return { recipients: list.length ? list : fallback, data };
}

export async function sendQuickShareNotification({ name, email, title, platform, pair, timeframe, direction }) {
  const { recipients, skipped } = await quickShareInbox();
  const to = (recipients || []).join(', ');
  if (skipped) return { sent: false, reason: 'Quick share emails are switched off in Admin → Email.', to };

  const config = await smtpConfigFor('quickshare');
  if (!config || !config.smtp_host) {
    console.log('[CeylonTraders] SMTP missing — quick share email skipped:', { name, title });
    return { sent: false, reason: 'SMTP is not configured.', to };
  }

  const transporter = buildTransport(config);
  try {
    await transporter.verify();
  } catch (err) {
    return { sent: false, reason: friendlySmtpError(err).message, to };
  }

  const subject = 'Quickly Approved Received CeylonTraders';
  const text = `Quickly Approved Received CeylonTraders

${name} asked for a quick approval.

Title- ${title}
Platform- ${platform || '—'}
Pair- ${pair || '—'}
Timeframe- ${timeframe || '—'}
Bias- ${direction || '—'}
Email- ${email}

Open Admin → Analysis and approve it now.`;

  const html = shell(
    subject,
    'CeylonTraders · member wants a quick approval',
    [
      ['Member', name],
      ['Email', email],
      ['Title', title],
      ['Platform', platform || '—'],
      ['Pair', pair || '—'],
      ['Timeframe', timeframe || '—'],
      ['Bias', direction || '—'],
    ],
    'You are receiving this because the member pressed “Click Now” under Do You Want Quickly Share? on the Analysis page. Normal publishes send no email.',
    { href: 'https://ceylontraders.vercel.app/admin', label: 'Open Analysis & approve' }
  );

  await transporter.sendMail({
    from: fromAddress(config),
    to: recipients,
    replyTo: replyToAddress(config, config.quick_share_email),
    subject,
    text,
    html,
  });

  return { sent: true, to };
}

// the six digit code a member types into the dashboard
export async function sendVerifyCode({ to, name, code, minutes = 30 }) {
  const config = await smtpConfigFor('verify');
  if (!config || !config.smtp_host) {
    console.log('[CeylonTraders] SMTP missing — verification code not emailed:', { to });
    return { sent: false, reason: 'SMTP is not configured. Add it in Admin → Email.' };
  }

  const transporter = buildTransport(config);
  try {
    await transporter.verify();
  } catch (err) {
    return { sent: false, reason: friendlySmtpError(err).message };
  }

  const subject = 'Verify Your Email CeylonTraders';
  const text = `Verify Your Email CeylonTraders

Hello ${name || 'trader'},

Your verification code is: ${code}

Type it in your dashboard to confirm this email address. The code works for ${minutes} minutes and can be used once.

If you did not create a CeylonTraders account you can ignore this email.`;

  const html = `
  <div style="background:#f5f5f7;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e8e8ed;border-radius:18px;overflow:hidden">
      <div style="background:#1d1d1f;padding:26px 28px">
        <div style="color:#ffffff;font-size:17px;font-weight:600;letter-spacing:-.02em">Verify Your Email CeylonTraders</div>
        <div style="color:#86868b;font-size:12px;margin-top:4px">CeylonTraders &middot; one small step</div>
      </div>
      <div style="padding:26px 28px 8px">
        <p style="margin:0 0 6px;color:#1d1d1f;font-size:14px">Hello ${name || 'trader'},</p>
        <p style="margin:0 0 20px;color:#6e6e73;font-size:13px;line-height:1.65">
          This is your CeylonTraders verification code. Type it in your dashboard to confirm this email address.
        </p>
        <div style="letter-spacing:.34em;font-size:30px;font-weight:700;color:#1d1d1f;background:#f5f5f7;border:1px solid #e8e8ed;border-radius:14px;padding:16px 0;text-align:center">${code}</div>
        <p style="margin:18px 0 0;color:#86868b;font-size:11.5px;line-height:1.6">
          The code works for ${minutes} minutes and can be used once. If you did not create a CeylonTraders account you can ignore this email.
        </p>
      </div>
      <div style="padding:18px 28px 26px"></div>
    </div>
  </div>`;

  await transporter.sendMail({
    from: fromAddress(config),
    to,
    replyTo: replyToAddress(config, config.verify_email),
    subject,
    text,
    html,
  });

  return { sent: true, to };
}

// ------------------------------------------------------------------
// ROUND 53 — "Check login" in Admin → Email.
// Logs in and reports back, without putting a message in anyone's inbox.
// ------------------------------------------------------------------
export async function checkSmtp(accountId) {
  const config = accountId ? await smtpConfigById(accountId) : await getSmtpConfig();
  if (!config || !String(config.smtp_host || '').trim()) {
    return { ok: false, message: 'No SMTP host saved yet.' };
  }

  const { port, secure } = transportPort(config);
  const auth = transportAuth(config);
  const facts = {
    account: config.account_name || 'Main SMTP settings',
    host: String(config.smtp_host).trim(),
    port,
    secure,
    user: auth.user,
    password: auth.pass ? `${auth.pass.length} characters` : 'not saved',
    spacesStripped: String(config.smtp_pass || '') !== auth.pass,
  };

  const transporter = buildTransport(config);
  try {
    await transporter.verify();
    transporter.close?.();
    return {
      ok: true,
      facts,
      message: `Logged in to ${facts.host}:${port} as ${facts.user || '(no user)'} — email is ready to send.`,
    };
  } catch (err) {
    try {
      transporter.close?.();
    } catch {}
    const friendly = friendlySmtpError(err);
    return { ok: false, facts, message: friendly.message };
  }
}
