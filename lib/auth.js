import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { canAny } from './adminSections';

const SECRET = process.env.SESSION_SECRET || 'ceylontraders-dev-secret-change-in-production';

export async function hashPassword(password) {
  return bcrypt.hash(password, 10);
}

export async function verifyPassword(password, hash) {
  return bcrypt.compare(password, hash);
}

// Signed token: base64(payload).hmac
export function signToken(payload) {
  const body = Buffer.from(JSON.stringify(payload)).toString('base64url');
  const sig = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  return `${body}.${sig}`;
}

export function verifyToken(token) {
  if (!token || !token.includes('.')) return null;
  const [body, sig] = token.split('.');
  const expected = crypto.createHmac('sha256', SECRET).update(body).digest('base64url');
  if (sig !== expected) return null;
  try {
    return JSON.parse(Buffer.from(body, 'base64url').toString('utf8'));
  } catch {
    return null;
  }
}

function parseCookies(request) {
  const header = request.headers.get('cookie') || '';
  const cookies = {};
  header.split(';').forEach((part) => {
    const idx = part.indexOf('=');
    if (idx > -1) {
      cookies[part.slice(0, idx).trim()] = decodeURIComponent(part.slice(idx + 1).trim());
    }
  });
  return cookies;
}

export function getMemberSession(request) {
  const cookies = parseCookies(request);
  return verifyToken(cookies.ct_session);
}

export function getAdminSession(request) {
  const cookies = parseCookies(request);
  const data = verifyToken(cookies.ct_admin);
  return data && data.admin ? data : null;
}

export function sessionCookie(name, value, maxAgeSeconds = 60 * 60 * 24 * 7) {
  return `${name}=${encodeURIComponent(value)}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAgeSeconds}${process.env.NODE_ENV === 'production' ? '; Secure' : ''}`;
}

export function clearCookie(name) {
  return `${name}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

/* ------------------------------------------------------------------
   Section-aware admin access
   The signed ct_admin token carries { admin, email, name, sections,
   owner }. Anything created before this existed has no `sections` and
   no `owner` — treat that as the full-access owner so existing logins
   keep working.
   ------------------------------------------------------------------ */


export function adminCan(request, sections) {
  const session = getAdminSession(request);
  if (!session) return false;
  const legacy = session.owner === undefined && session.sections === undefined;
  if (legacy) return true;
  return canAny(session, sections);
}

export function adminSession(request) {
  const session = getAdminSession(request);
  if (!session) return null;
  const legacy = session.owner === undefined && session.sections === undefined;
  return {
    ...session,
    owner: legacy ? true : !!session.owner,
    sections: legacy ? ['all'] : Array.isArray(session.sections) ? session.sections : [],
  };
}

// Returns a ready response when this admin may not touch a section:
// 401 when nobody is signed in, 403 when they are but lack the section.
// null means "go ahead".
export function adminDenied(request, sections) {
  const session = getAdminSession(request);
  if (!session) {
    return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
  }
  if (!adminCan(request, sections)) {
    return NextResponse.json(
      { error: 'Your admin account does not have access to this section.', code: 'NO_SECTION' },
      { status: 403 }
    );
  }
  return null;
}
