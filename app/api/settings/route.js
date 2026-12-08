export const dynamic = 'force-dynamic';
export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../lib/supabase';

// Public appearance settings — only the harmless look-and-feel values.
// Everything else (SMTP, API keys) stays behind /api/admin/settings.
export async function GET() {
  const fallback = { hero_logo_opacity: 8, hero_logo_url: '', ui_images: {}, market_bg_intensity: 30 };
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('site_settings')
      .select('hero_logo_opacity, hero_logo_url, ui_images, market_bg_intensity')
      .eq('id', 1)
      .single();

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
      },
    });
  } catch {
    return NextResponse.json({ settings: fallback });
  }
}
