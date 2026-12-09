export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { adminDenied } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';

const SECTIONS = ['events'];

const META =
  'id, title, description, location, event_date, image, link, published, position, created_at';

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
    return NextResponse.json({ events: data || [] });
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
    return NextResponse.json({ event: data });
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
    return NextResponse.json({ event: data });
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
