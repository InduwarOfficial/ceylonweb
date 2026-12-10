/*
  ROUND 53 — the sender every email leaves with.

  Gmail, Outlook, Yahoo and iCloud refuse a From address that is not the
  account you signed in with ("550 5.7.1 You are sending from a different
  account"). So the From is always the SMTP login, and the extra addresses in
  the admin panel fall back to Reply-To. A company mailbox on its own domain
  (info@ceylontraders.com) may of course send as another address on the same
  domain — that is respected here.

  Kept in its own file with no imports so it can be tested on its own.
*/

export const FALLBACK_SENDER = 'ceylontraders379@gmail.com';

const FREE_MAIL_HOSTS = [
  'gmail.com',
  'googlemail.com',
  'outlook.com',
  'hotmail.com',
  'live.com',
  'msn.com',
  'yahoo.com',
  'ymail.com',
  'icloud.com',
  'me.com',
];

export function hostOf(value) {
  const match = String(value || '').match(/@([^@><\s,;]+)/);
  return match ? match[1].toLowerCase() : '';
}

export function bareAddress(value) {
  const match = String(value || '').match(/[^\s@<>,;"]+@[^\s@<>,;"]+/);
  return match ? match[0] : '';
}

export function fromAddress(config = {}) {
  const login = bareAddress(config.smtp_user);
  const wanted = bareAddress(config.sender_email || config.smtp_from);
  const name = String(config.sender_name || 'CeylonTraders')
    .replace(/["<>]/g, '')
    .trim();

  let address = wanted || login;
  if (login && wanted && FREE_MAIL_HOSTS.includes(hostOf(login)) && hostOf(wanted) !== hostOf(login)) {
    address = login; // a free mailbox cannot send as another domain
  }
  if (!address) address = FALLBACK_SENDER;

  return `"${name || 'CeylonTraders'}" <${address}>`;
}

export function senderBare(config = {}) {
  return bareAddress(fromAddress(config));
}

// the address a human reply should reach — the panel address when it differs
export function replyToAddress(config = {}, ...candidates) {
  const sender = senderBare(config).toLowerCase();
  const list = [config.reply_to, ...candidates, config.admin_email];
  for (const candidate of list) {
    const found = String(candidate || '')
      .split(/[,;\s]+/)
      .map((v) => bareAddress(v))
      .filter(Boolean)[0];
    if (found && found.toLowerCase() !== sender) return found;
  }
  return undefined;
}

// Gmail shows an app password as "abcd efgh ijkl mnop" — the spaces are not
// part of it, and a password copied with them fails the login.
export function transportAuth(config = {}) {
  const raw = String(config.smtp_pass || '');
  const squeezed = raw.replace(/\s+/g, '');
  const pass = squeezed.length === 16 && raw !== squeezed ? squeezed : raw.trim();
  return { user: String(config.smtp_user || '').trim(), pass };
}

// 465 is always TLS, 587/25 always start plain and upgrade. Anything else
// follows the tick box.
export function transportPort(config = {}) {
  const port = parseInt(config.smtp_port || 587, 10) || 587;
  if (port === 465) return { port, secure: true };
  if (port === 587 || port === 25) return { port, secure: false };
  return { port, secure: !!config.smtp_secure };
}
