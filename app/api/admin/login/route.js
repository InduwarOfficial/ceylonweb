export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { signToken, sessionCookie } from '../../../../lib/auth';

const DEFAULT_ADMIN_EMAIL = 'ceylontraders379@gmail.com';

export async function POST(request) {
  try {
    const { email, password } = await request.json();
    const adminEmail = (process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL).toLowerCase().trim();
    const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

    if (
      String(email || '').toLowerCase().trim() === adminEmail &&
      String(password || '') === adminPassword
    ) {
      const token = signToken({ admin: true, email: adminEmail });
      const res = NextResponse.json({ success: true });
      res.headers.set('Set-Cookie', sessionCookie('ct_admin', token, 60 * 60 * 24 * 7));
      return res;
    }

    return NextResponse.json({ error: 'Incorrect email or password.' }, { status: 401 });
  } catch {
    return NextResponse.json({ error: 'Server error. Please try again.' }, { status: 500 });
  }
}
