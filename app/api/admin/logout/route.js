export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { clearCookie } from '../../../../lib/auth';

export async function POST() {
  const res = NextResponse.json({ success: true });
  res.headers.set('Set-Cookie', clearCookie('ct_admin'));
  return res;
}
