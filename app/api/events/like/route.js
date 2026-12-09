export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getMemberSession } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';

// Photos carry one reaction and nothing else: a like. Tap again to take it back.
export async function POST(request) {
  const session = getMemberSession(request);
  if (!session) {
    return NextResponse.json(
      { error: 'Sign in to like this photo.', needsAuth: true },
      { status: 401 }
    );
  }

  try {
    const body = await request.json();
    const imageId = String(body.image_id || '').trim();
    if (!imageId) return NextResponse.json({ error: 'Which photo?' }, { status: 400 });

    const supabase = getSupabaseAdmin();

    const { data: existing } = await supabase
      .from('event_likes')
      .select('id')
      .eq('image_id', imageId)
      .eq('member_id', session.memberId)
      .maybeSingle();

    if (existing) {
      const { error } = await supabase.from('event_likes').delete().eq('id', existing.id);
      if (error) throw error;
    } else {
      const { error } = await supabase
        .from('event_likes')
        .insert({ image_id: imageId, member_id: session.memberId });
      if (error && !/duplicate|conflict/i.test(error.message || '')) throw error;
    }

    const { count } = await supabase
      .from('event_likes')
      .select('id', { count: 'exact', head: true })
      .eq('image_id', imageId);

    return NextResponse.json({ success: true, liked: !existing, likes: count || 0 });
  } catch (e) {
    console.error('[events/like] POST error:', e);
    return NextResponse.json({ error: 'Could not save that like.' }, { status: 500 });
  }
}
