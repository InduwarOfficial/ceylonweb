export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { adminSession } from '../../../../lib/auth';

// Who is signed in, and which sections they may open.
export async function GET(request) {
  const session = adminSession(request);
  if (!session) {
    return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
  }
  return NextResponse.json({
    admin: {
      id: session.id || null,
      name: session.name || 'Admin',
      email: session.email,
      sections: session.sections,
      owner: session.owner,
    },
  });
}
