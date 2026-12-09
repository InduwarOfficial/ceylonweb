export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getMemberSession } from '../../../lib/auth';
import { getSupabaseAdmin } from '../../../lib/supabase';

// The public events list — what the site shows everyone, members or not.
// Photos come back as ids only; the browser pulls each picture from
// /api/events/image, which is cached, so this list stays small and fast.
export async function GET(request) {
  try {
    const supabase = getSupabaseAdmin();
    const session = getMemberSession(request);

    const { data, error } = await supabase
      .from('events')
      .select('id, title, description, location, event_date, image, link, position, created_at')
      .eq('published', true)
      .order('position', { ascending: true })
      .order('event_date', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false });

    if (error) {
      if (error.code === '42P01' || /does not exist|schema cache/i.test(error.message || '')) {
        return NextResponse.json({ events: [], setupRequired: true });
      }
      throw error;
    }

    const events = data || [];
    if (!events.length) return NextResponse.json({ events: [] });

    const { data: images } = await supabase
      .from('event_images')
      .select('id, event_id, position')
      .in(
        'event_id',
        events.map((e) => e.id)
      )
      .order('position', { ascending: true });

    const photos = images || [];
    let likes = [];
    if (photos.length) {
      const res = await supabase
        .from('event_likes')
        .select('image_id, member_id')
        .in(
          'image_id',
          photos.map((p) => p.id)
        );
      likes = res.data || [];
    }

    const counts = {};
    const mine = new Set();
    likes.forEach((l) => {
      counts[l.image_id] = (counts[l.image_id] || 0) + 1;
      if (session && l.member_id === session.memberId) mine.add(l.image_id);
    });

    const byEvent = {};
    photos.forEach((p) => {
      (byEvent[p.event_id] = byEvent[p.event_id] || []).push({
        id: p.id,
        url: `/api/events/image?id=${p.id}`,
        likes: counts[p.id] || 0,
        liked: mine.has(p.id),
      });
    });

    return NextResponse.json({
      events: events.map((e) => ({ ...e, photos: byEvent[e.id] || [] })),
    });
  } catch (e) {
    console.error('[events] GET error:', e);
    return NextResponse.json({ events: [] });
  }
}
