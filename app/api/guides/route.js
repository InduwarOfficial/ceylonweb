export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../lib/supabase';

// Public: the account-creation videos shown on the home page.
export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('guide_videos')
      .select('id, platform, title, thumbnail, youtube_url, position, created_at')
      .order('position', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      // table not created yet — the section simply hides itself
      if (error.code === '42P01' || /does not exist/i.test(error.message || '')) {
        return NextResponse.json({ guides: [], setupRequired: true });
      }
      throw error;
    }
    return NextResponse.json({ guides: data || [] });
  } catch (e) {
    console.error('[guides] GET error:', e);
    return NextResponse.json({ guides: [] });
  }
}
