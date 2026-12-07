export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabase';

// Public: a thumbnail was opened — count it so the admin can see
// which guide people actually watch.
export async function POST(request) {
  try {
    const { id } = await request.json();
    if (!id) return NextResponse.json({ error: 'Missing id.' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const { data } = await supabase
      .from('guide_videos')
      .select('id, clicks')
      .eq('id', id)
      .maybeSingle();

    if (!data) return NextResponse.json({ success: false }, { status: 404 });

    const { error } = await supabase
      .from('guide_videos')
      .update({ clicks: Number(data.clicks || 0) + 1 })
      .eq('id', id);

    if (error) throw error;
    return NextResponse.json({ success: true, clicks: Number(data.clicks || 0) + 1 });
  } catch (e) {
    console.error('[guides/click] error:', e);
    // never block the visitor from watching because a counter failed
    return NextResponse.json({ success: false });
  }
}
