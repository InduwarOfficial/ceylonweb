export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getMemberSession } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';

// ROUND 61 — a PNL screenshot is for signed-in members only. No session, no
// picture: this is the lock that actually holds, not the blur on the page.
export async function GET(request) {
  const session = getMemberSession(request);
  if (!session) {
    return NextResponse.json(
      { error: 'Sign in to view these results.', locked: true },
      { status: 401 }
    );
  }

  const id = new URL(request.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Which image?' }, { status: 400 });
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: image, error } = await supabase
      .from('pnl_images')
      .select('data')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!image?.data) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

    const match = String(image.data).match(/^data:([^;]+);base64,(.*)$/);
    if (!match) return NextResponse.json({ error: 'Broken image.' }, { status: 500 });

    const bytes = Buffer.from(match[2], 'base64');

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': match[1],
        'Content-Length': String(bytes.length),
        // the picture behind an id never changes
        'Cache-Control': 'private, max-age=604800',
      },
    });
  } catch (e) {
    const missing = /does not exist|could not find the table|schema cache|invalid input syntax|PGRST/i.test(
      String(e?.message || e)
    );
    console.error('[pnl/image] GET error:', e?.message || e);
    return NextResponse.json(
      { error: missing ? 'Not found.' : 'Could not load that image.' },
      { status: missing ? 404 : 500 }
    );
  }
}
