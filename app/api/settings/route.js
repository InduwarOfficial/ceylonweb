export const dynamic = 'force-dynamic';
export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../lib/supabase';

// Public appearance settings — only the harmless look-and-feel values.
// Everything else (SMTP, API keys) stays behind /api/admin/settings.
const HEX = /^#([0-9a-f]{3}|[0-9a-f]{6})$/i;

function parseColours(raw) {
  const list = Array.isArray(raw) ? raw : String(raw || '').split(',');
  const clean = list
    .map((c) => String(c || '').trim())
    .filter((c) => HEX.test(c))
    .slice(0, 4);
  return clean.length ? clean : ['#cfe0ff', '#e7d9ff', '#cdf2e6', '#ffdfeb'];
}

// Same, but an empty value stays empty — the home page uses this so that no
// pick means "reuse the site colours" instead of "reset to the palette".
function parseColoursRaw(raw) {
  return (Array.isArray(raw) ? raw : String(raw || '').split(','))
    .map((c) => String(c || '').trim())
    .filter((c) => HEX.test(c))
    .slice(0, 4);
}

export async function GET() {
  const fallback = {
    hero_logo_opacity: 8,
    hero_logo_url: '',
    ui_images: {},
    market_bg_intensity: 30,
    bg_colors: ['#cfe0ff', '#e7d9ff', '#cdf2e6', '#ffdfeb'],
    bg_brightness: 45,
    market_candle_size: 100,
    market_candle_speed: 50,
    stat_members: '1000+',
    stat_platforms: '5',
    stat_support: '24/7',
    stat_join: 'Free',
    home_bg_colors: [],
    home_bg_brightness: 45
  };
  const BASE = 'hero_logo_opacity, hero_logo_url, ui_images, market_bg_intensity';
  try {
    const supabase = getSupabaseAdmin();
    let { data, error } = await supabase
      .from('site_settings')
      .select(
        `${BASE}, bg_colors, bg_brightness, market_candle_size, market_candle_speed, stat_members, stat_platforms, stat_support, stat_join, home_bg_colors, home_bg_brightness`
      )
      .eq('id', 1)
      .single();

    // The newer columns arrive with supabase/INSTALL-ALL.sql — until then read
    // the older ones so the rest of the settings still work.
    if (error) {
      const withBg = await supabase
        .from('site_settings')
        .select(`${BASE}, bg_colors, bg_brightness`)
        .eq('id', 1)
        .single();
      if (!withBg.error) {
        data = withBg.data;
        error = null;
      } else {
        const retry = await supabase.from('site_settings').select(BASE).eq('id', 1).single();
        data = retry.data;
        error = retry.error;
      }
    }

    if (error || !data) return NextResponse.json({ settings: fallback });

    const value = Number(data.hero_logo_opacity);
    return NextResponse.json({
      settings: {
        hero_logo_opacity: Number.isFinite(value) ? Math.min(100, Math.max(0, value)) : 8,
        hero_logo_url: data.hero_logo_url || '',
        ui_images: data.ui_images && typeof data.ui_images === 'object' ? data.ui_images : {},
        market_bg_intensity: Number.isFinite(Number(data.market_bg_intensity))
          ? Math.min(100, Math.max(0, Number(data.market_bg_intensity)))
          : 30,
        bg_colors: parseColours(data.bg_colors),
        bg_brightness: Number.isFinite(Number(data.bg_brightness))
          ? Math.min(100, Math.max(0, Number(data.bg_brightness)))
          : 45,
        market_candle_size: Number.isFinite(Number(data.market_candle_size))
          ? Math.min(200, Math.max(40, Number(data.market_candle_size)))
          : 100,
        market_candle_speed: Number.isFinite(Number(data.market_candle_speed))
          ? Math.min(100, Math.max(0, Number(data.market_candle_speed)))
          : 50,
        stat_members: data.stat_members || '1000+',
        stat_platforms: data.stat_platforms || '5',
        stat_support: data.stat_support || '24/7',
        stat_join: data.stat_join || 'Free',
        home_bg_colors: parseColoursRaw(data.home_bg_colors),
        home_bg_brightness: Number.isFinite(Number(data.home_bg_brightness))
          ? Math.min(100, Math.max(0, Number(data.home_bg_brightness)))
          : 45,
      },
    });
  } catch {
    return NextResponse.json({ settings: fallback });
  }
}
