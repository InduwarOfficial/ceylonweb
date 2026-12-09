// One place for the signal wording — the admin console preview, the saved row
// and the email that goes out all read from here, so they can never drift.

export const SIGNAL_DIRECTIONS = ['BUY', 'SELL'];

export const SIGNAL_AUDIENCES = [
  { key: 'new', label: 'New members' },
  { key: 'existing', label: 'Existing members' },
];

export function normaliseDirection(value) {
  const v = String(value || '').trim().toUpperCase();
  return SIGNAL_DIRECTIONS.includes(v) ? v : 'BUY';
}

// "both" | "new" | "existing" — the same vocabulary the PDF library uses.
export function normaliseAudience(value) {
  const v = String(value || '').trim().toLowerCase();
  if (v === 'new' || v === 'existing' || v === 'both') return v;
  return 'both';
}

export function audienceLabel(value) {
  if (value === 'new') return 'New members only';
  if (value === 'existing') return 'Existing members only';
  return 'New + existing members';
}

export function audienceIntro(value) {
  if (value === 'new') return 'to our new members';
  if (value === 'existing') return 'to our existing members';
  return 'to all our members';
}

function clean(value, fallback = '') {
  const v = String(value ?? '').trim();
  return v || fallback;
}

// The exact block our members are used to seeing in the group.
// Blank take-profits are skipped, so TP 3 can be a number or "HOLD".
export function composeSignal(signal = {}) {
  const currency = clean(signal.currency, 'GOLD').toUpperCase();
  const direction = normaliseDirection(signal.direction);
  const entry = clean(signal.entry_price);
  const tp1 = clean(signal.take_profit_1);
  const tp2 = clean(signal.take_profit_2);
  const tp3 = clean(signal.take_profit_3);
  const stop = clean(signal.stop_loss);

  const lines = [`📊 ${currency} ${direction} Now ✅`, ''];

  if (entry) lines.push(`Entry Price ➡️ ${entry}`, '');
  if (tp1) lines.push(`✔️ TP 1 = ${tp1}`, '');
  if (tp2) lines.push(`✔️ TP 2 = ${tp2}`, '');
  if (tp3) lines.push(`✔️ TP 3 = ${tp3}`, '');
  if (stop) lines.push(`🔴 Stop Loss = ${stop}`, '');

  lines.push(
    'CEYLON TRADERS VIP SIGNAL 💯',
    '',
    'Use Small Lot Size & Manage Your Risk 💵',
    '',
    '🔼 Powered By CEYLON TRADERS !'
  );

  const text = lines.join('\n');
  const subject = `Ceylon Traders VIP SIGNAL — ${currency} ${direction}`;

  return {
    subject,
    text,
    title: `${currency} ${direction}`,
    rows: [
      { label: 'Entry Price', value: entry },
      { label: 'TP 1', value: tp1 },
      { label: 'TP 2', value: tp2 },
      { label: 'TP 3', value: tp3 },
      { label: 'Stop Loss', value: stop },
    ].filter((r) => r.value),
  };
}

const esc = (v) =>
  String(v ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

// The HTML twin of the block above — dark header, one clean card.
export function composeSignalHtml(signal = {}) {
  const built = composeSignal(signal);
  const currency = clean(signal.currency, 'GOLD').toUpperCase();
  const direction = normaliseDirection(signal.direction);
  const isBuy = direction === 'BUY';

  const row = (label, value) => `
      <tr>
        <td style="padding:12px 0;border-bottom:1px solid #ececf0;font-size:13px;color:#6e6e73;letter-spacing:.02em">${esc(
          label
        )}</td>
        <td style="padding:12px 0;border-bottom:1px solid #ececf0;font-size:15px;font-weight:700;color:#1d1d1f;text-align:right">${esc(
          value
        )}</td>
      </tr>`;

  return `
  <div style="background:#f5f5f7;padding:32px 16px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif">
    <div style="max-width:520px;margin:0 auto;background:#ffffff;border:1px solid #e8e8ed;border-radius:20px;overflow:hidden">

      <div style="background:#111113;padding:26px 28px">
        <div style="color:#86868b;font-size:10.5px;font-weight:700;letter-spacing:.16em;text-transform:uppercase">Ceylon Traders · VIP signal</div>
        <div style="color:#ffffff;font-size:22px;font-weight:700;letter-spacing:-.02em;margin-top:8px">
          📊 ${esc(currency)} ${esc(direction)} <span style="color:#f0b429">Now</span> ✅
        </div>
      </div>

      <div style="padding:22px 28px 6px">
        <table style="width:100%;border-collapse:collapse">
          ${built.rows.map((r) => row(r.label, r.value)).join('')}
        </table>
      </div>

      <div style="padding:8px 28px 26px">
        <div style="margin-top:18px;padding:16px 18px;border-radius:14px;background:${
          isBuy ? 'rgba(52,199,89,.09)' : 'rgba(255,59,48,.08)'
        };border:1px solid ${isBuy ? 'rgba(52,199,89,.32)' : 'rgba(255,59,48,.28)'}">
          <div style="font-size:12.5px;font-weight:700;color:#1d1d1f;letter-spacing:.02em">CEYLON TRADERS VIP SIGNAL 💯</div>
          <div style="margin-top:6px;font-size:12.5px;line-height:1.6;color:#4a4a4f">Use Small Lot Size &amp; Manage Your Risk 💵</div>
        </div>
        <p style="margin:20px 0 0;font-size:11px;letter-spacing:.1em;text-transform:uppercase;color:#a1a1a6">🔼 Powered By CEYLON TRADERS !</p>
      </div>
    </div>
  </div>`;
}

// The plain-text block used inside the admin preview.
export function signalPreview(signal) {
  return composeSignal(signal).text;
}

// Copy-paste fix for "Signals are not set up yet". Running this once in
// Supabase → SQL Editor is enough; the notify line refreshes PostgREST so the
// site sees the new table immediately (without it the API can keep answering
// "table not found" for a while).
export const SIGNALS_SETUP_SQL = `create table if not exists public.signals (
  id              uuid primary key default gen_random_uuid(),
  currency        text not null,
  direction       text not null default 'BUY',
  entry_price     text default '',
  take_profit_1   text default '',
  take_profit_2   text default '',
  take_profit_3   text default '',
  stop_loss       text default '',
  audience        text not null default 'both',
  subject         text default '',
  email_thread_id text default '',
  send_count      int  not null default 0,
  last_sent_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists signals_created_idx on public.signals (created_at desc);

alter table public.signals enable row level security;

notify pgrst, 'reload schema';`;
