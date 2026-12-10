export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { adminDenied } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';

/*
  ROUND 61 — Admin → PNL.

  One entry = one trading day's result:
    trade_date   the day it happened
    pips         how many pips it made
    profit       the money it made on a 0.01 lot
    note         a line of context (optional)
    images       screenshots, stored right here as data URLs

    GET    → every entry with its picture ids
    POST   → create an entry (with pictures)
    PUT    → edit an entry: the numbers, the pictures, or hide/show it
    DELETE → remove an entry and its pictures
*/

const SECTIONS = ['pnl'];

const META = 'id, trade_date, pips, profit, note, published, position, created_at';

const MAX_IMAGES = 8;
const MAX_IMAGE_CHARS = 900_000; // ≈ 650 KB per picture after the browser shrinks it

const isMissing = (e) =>
  e && (e.code === '42P01' || /does not exist|schema cache/i.test(e.message || ''));

function cleanImages(list) {
  const out = [];
  for (const item of Array.isArray(list) ? list : []) {
    const value = typeof item === 'string' ? item : item?.data;
    if (!value || typeof value !== 'string') continue;
    if (!/^data:image\/(jpeg|png|webp);base64,/.test(value)) continue;
    if (value.length > MAX_IMAGE_CHARS) continue;
    out.push(value);
    if (out.length >= MAX_IMAGES) break;
  }
  return out;
}

async function saveImages(supabase, entryId, images) {
  if (!images.length) return;
  const rows = images.map((data, index) => ({ entry_id: entryId, data, position: index }));
  const { error } = await supabase.from('pnl_images').insert(rows);
  if (error && !isMissing(error)) throw error;
}

async function imagesFor(supabase, entryIds) {
  if (!entryIds.length) return {};
  const { data, error } = await supabase
    .from('pnl_images')
    .select('id, entry_id, position')
    .in('entry_id', entryIds)
    .order('position', { ascending: true });
  if (error && !isMissing(error)) throw error;

  const map = {};
  (data || []).forEach((img) => {
    (map[img.entry_id] = map[img.entry_id] || []).push({
      id: img.id,
      url: `/api/pnl/image?id=${img.id}`,
    });
  });
  return map;
}

// the picture ids an edit wants to keep
function cleanKeepIds(list) {
  const wanted = new Set();
  for (const item of Array.isArray(list) ? list : []) {
    const id = typeof item === 'string' ? item : item?.id;
    if (id && /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id)) {
      wanted.add(id);
    }
  }
  return wanted;
}

// "2026-12-05" or anything the date input sends → a real date
function cleanDate(value) {
  const raw = String(value || '').trim();
  if (!raw) return null;
  const date = new Date(raw);
  if (Number.isNaN(date.getTime())) return null;
  return date.toISOString().slice(0, 10);
}

function clean(body = {}) {
  return {
    trade_date: cleanDate(body.trade_date || body.date),
    pips: Number(body.pips) || 0,
    profit: Number(body.profit) || 0,
    note: String(body.note || '').trim(),
    published: body.published === undefined ? true : !!body.published,
    position: Number(body.position) || 0,
  };
}

export async function GET(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('pnl_entries')
      .select(META)
      .order('trade_date', { ascending: false, nullsFirst: false })
      .order('position', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      if (isMissing(error)) return NextResponse.json({ entries: [], setupRequired: true });
      throw error;
    }

    const list = data || [];
    const map = await imagesFor(
      supabase,
      list.map((e) => e.id)
    );

    return NextResponse.json({
      entries: list.map((e) => ({ ...e, images: map[e.id] || [] })),
    });
  } catch (e) {
    console.error('[admin/pnl] GET error:', e?.message || e);
    return NextResponse.json({ error: 'Could not load the PNL entries.' }, { status: 500 });
  }
}

export async function POST(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;

  try {
    const body = await request.json().catch(() => ({}));
    const row = clean(body);

    if (!row.trade_date) {
      return NextResponse.json({ error: 'Pick the date of the result.' }, { status: 400 });
    }

    const images = cleanImages(body.images || body.photos);
    if (!images.length) {
      return NextResponse.json(
        { error: 'Add at least one screenshot — the result needs proof.' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.from('pnl_entries').insert(row).select(META).single();

    if (error) {
      if (isMissing(error)) {
        return NextResponse.json(
          { error: 'Run supabase/INSTALL-ALL.sql once to add the PNL tables.' },
          { status: 500 }
        );
      }
      throw error;
    }

    await saveImages(supabase, data.id, images);
    const map = await imagesFor(supabase, [data.id]);

    return NextResponse.json({
      entry: { ...data, images: map[data.id] || [] },
      message: `Saved — ${images.length} screenshot${images.length === 1 ? '' : 's'} on the board.`,
    });
  } catch (e) {
    console.error('[admin/pnl] POST error:', e?.message || e);
    return NextResponse.json({ error: 'Could not save that result.' }, { status: 500 });
  }
}

export async function PUT(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;

  try {
    const body = await request.json().catch(() => ({}));
    if (!body.id) return NextResponse.json({ error: 'Which entry?' }, { status: 400 });

    const supabase = getSupabaseAdmin();

    // a quick hide/show sends only { id, published }
    const onlyToggle =
      body.toggle === true ||
      (body.published !== undefined && body.trade_date === undefined && body.images === undefined);

    if (onlyToggle && body.published !== undefined) {
      const { data, error } = await supabase
        .from('pnl_entries')
        .update({ published: !!body.published })
        .eq('id', body.id)
        .select(META)
        .maybeSingle();
      if (error) throw error;
      if (!data) return NextResponse.json({ error: 'That result is gone.' }, { status: 404 });

      const map = await imagesFor(supabase, [data.id]);
      return NextResponse.json({
        entry: { ...data, images: map[data.id] || [] },
        message: data.published ? 'Result is showing on the site again.' : 'Result hidden from the site.',
      });
    }

    const row = clean(body);
    if (!row.trade_date) {
      return NextResponse.json({ error: 'Pick the date of the result.' }, { status: 400 });
    }

    const keep = cleanKeepIds(body.keep_images);
    const fresh = cleanImages(body.images || body.photos);

    // what the entry will have once this edit is saved
    const { data: existing, error: readErr } = await supabase
      .from('pnl_images')
      .select('id')
      .eq('entry_id', body.id);
    if (readErr && !isMissing(readErr)) throw readErr;

    const existingIds = (existing || []).map((img) => img.id);
    const keptIds = existingIds.filter((id) => keep.has(id));
    if (keptIds.length + fresh.length === 0) {
      return NextResponse.json(
        { error: 'Keep at least one screenshot — the result needs proof.' },
        { status: 400 }
      );
    }

    const { data, error } = await supabase
      .from('pnl_entries')
      .update(row)
      .eq('id', body.id)
      .select(META)
      .maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: 'That result is gone.' }, { status: 404 });

    // drop the pictures the admin removed, then add the new ones
    const dropped = existingIds.filter((id) => !keptIds.includes(id));
    if (dropped.length) {
      const { error: delErr } = await supabase.from('pnl_images').delete().in('id', dropped);
      if (delErr && !isMissing(delErr)) throw delErr;
    }
    if (fresh.length) {
      const startAt = keptIds.length;
      const rows = fresh.map((image, index) => ({
        entry_id: data.id,
        data: image,
        position: startAt + index,
      }));
      const { error: insErr } = await supabase.from('pnl_images').insert(rows);
      if (insErr && !isMissing(insErr)) throw insErr;
    }

    const map = await imagesFor(supabase, [data.id]);
    return NextResponse.json({
      entry: { ...data, images: map[data.id] || [] },
      message: 'Result updated.',
    });
  } catch (e) {
    console.error('[admin/pnl] PUT error:', e?.message || e);
    return NextResponse.json({ error: 'Could not update that result.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Which entry?' }, { status: 400 });

    const supabase = getSupabaseAdmin();

    // pictures first, then the entry itself
    const { error: imgErr } = await supabase.from('pnl_images').delete().eq('entry_id', id);
    if (imgErr && !isMissing(imgErr)) throw imgErr;

    const { error } = await supabase.from('pnl_entries').delete().eq('id', id);
    if (error) throw error;

    return NextResponse.json({ success: true, message: 'Result deleted.' });
  } catch (e) {
    console.error('[admin/pnl] DELETE error:', e?.message || e);
    return NextResponse.json({ error: 'Could not delete that result.' }, { status: 500 });
  }
}
