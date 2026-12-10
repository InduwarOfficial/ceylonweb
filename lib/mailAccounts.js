/*
  ROUND 53 — more than one mailbox.

  Every kind of email the site sends is a "purpose". A purpose can point at its
  own SMTP account (site_settings.mail_routes[purpose] = mail_accounts.id). With
  no route, the account marked default is used, and with no accounts at all the
  main SMTP settings in Admin → Email keep working exactly as before.
*/

// every purpose the site can send, in the order the panel shows them
export const MAIL_PURPOSES = [
  {
    id: 'approvals',
    label: 'New member / ID approval',
    hint: 'Tells the admin an ID is waiting to be approved.',
  },
  {
    id: 'contact',
    label: 'Contact messages',
    hint: 'Name, email and message from the contact page.',
  },
  {
    id: 'livechat',
    label: 'Live chat requests',
    hint: 'A visitor is asking to chat.',
  },
  {
    id: 'quickshare',
    label: 'Quick share approvals',
    hint: 'A member pressed “Click Now” on the Analysis page.',
  },
  {
    id: 'verify',
    label: 'Member email verification codes',
    hint: 'The 6 digit code a member types into their dashboard.',
  },
  {
    id: 'signals',
    label: 'Signal broadcasts',
    hint: 'Signals sent to a member group.',
  },
  {
    id: 'test',
    label: 'Test emails',
    hint: 'The Send test button in this panel.',
  },
];

export const MAIL_PURPOSE_IDS = MAIL_PURPOSES.map((p) => p.id);

export function emptyAccount() {
  return {
    name: '',
    host: '',
    port: 587,
    username: '',
    password: '',
    secure: false,
    sender_name: 'CeylonTraders',
    sender_email: '',
    reply_to: '',
    is_default: false,
    enabled: true,
  };
}

// A row from mail_accounts turned into the shape lib/mailer.js already knows.
export function accountToConfig(account, base = {}) {
  return {
    ...base,
    smtp_host: String(account.host || '').trim(),
    smtp_port: parseInt(account.port || 587, 10) || 587,
    smtp_user: String(account.username || '').trim(),
    smtp_pass: account.password || '',
    smtp_secure: !!account.secure,
    sender_name: account.sender_name || base.sender_name || 'CeylonTraders',
    sender_email: account.sender_email || '',
    reply_to: account.reply_to || '',
    account_name: account.name || '',
    account_id: account.id,
  };
}

// Pure: which account should send this purpose? null means "the main one".
export function pickAccountFor(purpose, accounts = [], routes = {}) {
  const usable = (accounts || []).filter((a) => a && a.enabled !== false && a.host);
  if (!usable.length) return null;

  const wanted = routes && typeof routes === 'object' ? routes[purpose] : null;
  if (wanted) {
    const match = usable.find((a) => a.id === wanted);
    if (match) return match;
  }
  const fallback = usable.find((a) => a.is_default) || null;
  return fallback;
}

export function validateAccount(input = {}) {
  const name = String(input.name || '').trim();
  const host = String(input.host || '').trim();
  const username = String(input.username || '').trim();
  const port = parseInt(input.port || 587, 10);

  if (!name) return 'Give the account a name, for example “Gmail — orders”.';
  if (!host) return 'The SMTP host is empty — for Gmail it is smtp.gmail.com.';
  if (!(port > 0 && port < 65536)) return 'The port must be a number such as 587 or 465.';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(username))
    return 'The username is usually the full email address.';
  return null;
}
