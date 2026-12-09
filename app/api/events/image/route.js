export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabase';

// Serves one event photo. Public (events are public), cached hard, so a gallery
// of ten pictures costs one request each and then nothing.
export async function GET(request) {
  const id = new URL(request.url).searchParams.get('id');
  if (!id) return NextResponse.json({ error: 'Which photo?' }, { status: 400 });
  // ids are uuids — anything else can never match, so skip the round trip
  if (!/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
    return NextResponse.json({ error: 'Not found.' }, { status: 404 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: photo, error } = await supabase
      .from('event_images')
      .select('data')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!photo?.data) return NextResponse.json({ error: 'Not found.' }, { status: 404 });

    const match = String(photo.data).match(/^data:([^;]+);base64,(.*)$/);
    if (!match) return NextResponse.json({ error: 'Broken photo.' }, { status: 500 });

    const bytes = Buffer.from(match[2], 'base64');

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': match[1],
        'Content-Length': String(bytes.length),
        // the picture behind an id never changes
        'Cache-Control': 'public, max-age=31536000, immutable',
      },
    });
  } catch (e) {
    // a missing table/row should read as "not found", not as a crash
    const missing = /does not exist|could not find the table|schema cache|invalid input syntax|PGRST/i.test(
      String(e?.message || e)
    );
    console.error('[events/image] GET error:', e?.message || e);
    return NextResponse.json(
      { error: missing ? 'Not found.' : 'Could not load that photo.' },
      { status: missing ? 404 : 500 }
    );
  }
}
