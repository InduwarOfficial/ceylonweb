export const dynamic = 'force-dynamic';
export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../lib/supabase';

// Members-only: the published lessons shown in the dashboard.
export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('lessons')
      .select('id, title, thumbnail, youtube_url, summary, position, created_at')
      .eq('published', true)
      .order('position', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      if (error.code === '42P01' || /does not exist/i.test(error.message || '')) {
        return NextResponse.json({ lessons: [], setupRequired: true });
      }
      throw error;
    }
    return NextResponse.json({ lessons: data || [] });
  } catch (e) {
    console.error('[lessons] GET error:', e);
    return NextResponse.json({ lessons: [] });
  }
}
