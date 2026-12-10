export const dynamic = 'force-dynamic';
export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getMemberSession } from '../../../lib/auth';
import { getSupabaseAdmin } from '../../../lib/supabase';

/*
  ROUND 61 — the public PNL board on the home page.

  Every entry is one trading result: a date, the pips it made, the profit it
  made on a 0.01 lot, and the screenshots that prove it.

  Who sees what:
    • visitors (no sign-in)  → counts only, no image ids at all, so there is
      nothing to open and nothing to steal
    • signed-in members      → the image ids, which /api/pnl/image turns into
      the real screenshots
*/

function isMissing(error) {
  return (
    error?.code === '42P01' ||
    /does not exist|could not find the table|schema cache/i.test(error?.message || '')
  );
}

export async function GET(request) {
  try {
    const supabase = getSupabaseAdmin();
    const session = getMemberSession(request);

    const { data: entries, error } = await supabase
      .from('pnl_entries')
      .select('id, trade_date, pips, profit, note, position, created_at')
      .eq('published', true)
      .order('trade_date', { ascending: false, nullsFirst: false })
      .order('position', { ascending: true })
      .order('created_at', { ascending: false })
      .limit(60);

    if (error) {
      if (isMissing(error)) {
        return NextResponse.json({ entries: [], total: 0, locked: !session, setupRequired: true });
      }
      throw error;
    }

    const list = entries || [];
    if (!list.length) {
      return NextResponse.json({ entries: [], total: 0, locked: !session });
    }

    const { data: images, error: imgErr } = await supabase
      .from('pnl_images')
      .select('id, entry_id, position')
      .in(
        'entry_id',
        list.map((e) => e.id)
      )
      .order('position', { ascending: true });

    if (imgErr && !isMissing(imgErr)) throw imgErr;

    const byEntry = {};
    (images || []).forEach((img) => {
      if (!byEntry[img.entry_id]) byEntry[img.entry_id] = [];
      byEntry[img.entry_id].push(img.id);
    });

    // totals for the headline strip — pips and profit add up
    const totalPips = list.reduce((sum, e) => sum + (Number(e.pips) || 0), 0);
    const totalProfit = list.reduce((sum, e) => sum + (Number(e.profit) || 0), 0);

    return NextResponse.json({
      entries: list.map((e) => {
        const ids = byEntry[e.id] || [];
        return {
          id: e.id,
          trade_date: e.trade_date,
          pips: Number(e.pips) || 0,
          profit: Number(e.profit) || 0,
          note: e.note || '',
          image_count: ids.length,
          // guests get the shape of the card, never the picture behind it
          image_ids: session ? ids : [],
        };
      }),
      total: list.length,
      locked: !session,
      total_pips: totalPips,
      total_profit: totalProfit,
    });
  } catch (e) {
    console.error('[pnl] GET error:', e?.message || e);
    return NextResponse.json({ entries: [], total: 0, locked: true });
  }
}
