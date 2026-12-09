export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../lib/supabase';

// The public events list — what the site shows everyone.
export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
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
    return NextResponse.json({ events: data || [] });
  } catch (e) {
    console.error('[events] GET error:', e);
    return NextResponse.json({ events: [] });
  }
}
