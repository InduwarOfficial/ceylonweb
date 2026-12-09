export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { adminDenied } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';

const SECTIONS = ['events'];

const META =
  'id, title, description, location, event_date, image, link, published, position, created_at';

const MAX_PHOTOS = 10;
const MAX_PHOTO_CHARS = 900_000; // ≈ 650 KB per picture after the browser compresses it

// Accepts data:image/... strings only — never a remote URL, so a photo can
// not disappear from under us.
function cleanPhotos(list) {
  const out = [];
  for (const item of Array.isArray(list) ? list : []) {
    const value = typeof item === 'string' ? item : item?.data;
    if (!value || typeof value !== 'string') continue;
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(value)) continue;
    if (value.length > MAX_PHOTO_CHARS) continue;
    out.push(value);
    if (out.length >= MAX_PHOTOS) break;
  }
  return out;
}

// Stores the pictures that arrived with an event, in order.
async function savePhotos(supabase, eventId, photos) {
  if (!photos.length) return;
  const rows = photos.map((data, index) => ({ event_id: eventId, data, position: index }));
  const { error } = await supabase.from('event_images').insert(rows);
  if (error && !/does not exist|schema cache/i.test(error.message || '')) throw error;
}

// The photo ids of an event, so the console can show and delete them.
async function photosFor(supabase, eventIds) {
  if (!eventIds.length) return {};
  const { data } = await supabase
    .from('event_images')
    .select('id, event_id, position')
    .in('event_id', eventIds)
    .order('position', { ascending: true });

  const map = {};
  (data || []).forEach((p) => {
    (map[p.event_id] = map[p.event_id] || []).push({
      id: p.id,
      url: `/api/events/image?id=${p.id}`,
    });
  });
  return map;
}

const isMissing = (e) =>
  e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''));

function clean(body = {}) {
  const patch = {
    title: String(body.title || '').trim(),
    description: String(body.description || '').trim(),
    location: String(body.location || '').trim(),
    image: String(body.image || '').trim(),
    link: String(body.link || '').trim(),
    event_date: body.event_date ? String(body.event_date).trim() : null,
    published: body.published === undefined ? true : !!body.published,
    position: Number(body.position) || 0,
  };
  return patch;
}

export async function GET(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('events')
      .select(META)
      .order('position', { ascending: true })
      .order('event_date', { ascending: true, nullsFirst: false })
      .order('created_at', { ascending: false });
    if (error) {
      if (isMissing(error)) return NextResponse.json({ events: [], setupRequired: true });
      throw error;
    }

    const events = data || [];
    const photoMap = await photosFor(
      supabase,
      events.map((e) => e.id)
    );

    return NextResponse.json({
      events: events.map((e) => ({ ...e, photos: photoMap[e.id] || [] })),
    });
  } catch (e) {
    console.error('[admin/events] GET error:', e);
    return NextResponse.json({ error: e.message || 'Could not load events.' }, { status: 500 });
  }
}

export async function POST(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;
  try {
    const body = await request.json();
    const row = clean(body);
    if (!row.title) return NextResponse.json({ error: 'Give the event a title.' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from('events').insert(row).select(META).single();
    if (error) throw error;

    const photos = cleanPhotos(body.photos || body.images);
    await savePhotos(supabase, data.id, photos);

    const photoMap = await photosFor(supabase, [data.id]);
    return NextResponse.json({
      event: { ...data, photos: photoMap[data.id] || [] },
      message: photos.length
        ? `Event published with ${photos.length} photo${photos.length === 1 ? '' : 's'}.`
        : 'Event published.',
    });
  } catch (e) {
    console.error('[admin/events] POST error:', e);
    return NextResponse.json({ error: e.message || 'Could not save the event.' }, { status: 500 });
  }
}

export async function PUT(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;
  try {
    const body = await request.json();
    if (!body.id) return NextResponse.json({ error: 'Which event?' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const patch = {};
    const row = clean(body);
    Object.keys(row).forEach((k) => {
      if (body[k] !== undefined) patch[k] = row[k];
    });
    if (body.title !== undefined && !patch.title) {
      return NextResponse.json({ error: 'Give the event a title.' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('events')
      .update(patch)
      .eq('id', body.id)
      .select(META)
      .single();
    if (error) throw error;

    // remove a picture the admin took out
    if (body.remove_photo_id) {
      await supabase.from('event_images').delete().eq('id', String(body.remove_photo_id));
    }

    // add the new pictures to the end of the set
    const added = cleanPhotos(body.photos || body.images);
    if (added.length) {
      const { count } = await supabase
        .from('event_images')
        .select('id', { count: 'exact', head: true })
        .eq('event_id', data.id);
      await savePhotos(supabase, data.id, added);
      const photoMap = await photosFor(supabase, [data.id]);
      return NextResponse.json({
        event: { ...data, photos: photoMap[data.id] || [] },
        message: `${added.length} photo${added.length === 1 ? '' : 's'} added.`,
        had: count || 0,
      });
    }

    const photoMap = await photosFor(supabase, [data.id]);
    return NextResponse.json({
      event: { ...data, photos: photoMap[data.id] || [] },
      message: body.remove_photo_id ? 'Photo removed.' : 'Event updated.',
    });
  } catch (e) {
    console.error('[admin/events] PUT error:', e);
    return NextResponse.json({ error: e.message || 'Could not update the event.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;
  try {
    const { searchParams } = new URL(request.url);
    // removing a single photo from an event
    const photoId = searchParams.get('photo');
    if (photoId) {
      const supabasePhoto = getSupabaseAdmin();
      const { error: photoError } = await supabasePhoto
        .from('event_images')
        .delete()
        .eq('id', photoId);
      if (photoError) throw photoError;
      return NextResponse.json({ success: true, message: 'Photo removed.' });
    }

    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Which event?' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('events').delete().eq('id', id);
    if (error) throw error;
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('[admin/events] DELETE error:', e);
    return NextResponse.json({ error: e.message || 'Could not delete the event.' }, { status: 500 });
  }
}
