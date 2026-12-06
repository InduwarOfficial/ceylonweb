import { NextResponse } from 'next/server';
import { signToken, sessionCookie } from '../../../../lib/auth';

export async function POST(request) {
  const { email, password } = await request.json();
  const adminEmail = process.env.ADMIN_EMAIL || 'admin@ceylontraders.com';
  const adminPassword = process.env.ADMIN_PASSWORD || 'admin123';

  if (email === adminEmail && password === adminPassword) {
    const token = signToken({ admin: true, email });
    const res = NextResponse.json({ success: true });
    res.headers.set('Set-Cookie', sessionCookie('ct_admin', token, 60 * 60 * 8));
    return res;
  }
  return NextResponse.json({ error: 'වැරදි Email / Password එකක්.' }, { status: 401 });
}
