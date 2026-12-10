export const dynamic = 'force-dynamic';
export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getMemberSession } from '../../../lib/auth';
import { getSupabaseAdmin } from '../../../lib/supabase';
import { checkEmailAccess } from '../../../lib/memberAccess';

// Members-only: the published lessons for the member asking. A lesson can be
// sent to new members, to existing members, or to both — the admin picks.
export async function GET(request) {
  const session = getMemberSession(request);

  try {
    const supabase = getSupabaseAdmin();

    // ROUND 60 — an unconfirmed email keeps the library shut
    if (session) {
      const access = await checkEmailAccess(supabase, session.memberId);
      if (access.locked) {
        return NextResponse.json({
          lessons: [],
          total: 0,
          locked: true,
          reason: 'email_unverified',
          email: access.email,
          message: access.message,
        });
      }
    }

    // which kind of member is asking? no session -> show the common ones only
    let type = '';
    if (session) {
      const { data: member } = await supabase
        .from('members')
        .select('member_type')
        .eq('id', session.memberId)
        .maybeSingle();
      type = member?.member_type === 'new' ? 'new' : 'existing';
    }

    const COLUMNS = 'id, title, thumbnail, youtube_url, summary, position, created_at, audience';
    let query = supabase
      .from('lessons')
      .select(COLUMNS)
      .eq('published', true);

    if (type) {
      query = query.in('audience', type === 'new' ? ['new', 'both'] : ['existing', 'both']);
    }

    let { data, error } = await query
      .order('position', { ascending: true })
      .order('created_at', { ascending: false });

    // older database without the audience column: everyone sees everything
    if (error && /audience/i.test(error.message || '')) {
      const retry = await supabase
        .from('lessons')
        .select('id, title, thumbnail, youtube_url, summary, position, created_at')
        .eq('published', true)
        .order('position', { ascending: true })
        .order('created_at', { ascending: false });
      data = (retry.data || []).map((l) => ({ ...l, audience: 'both' }));
      error = retry.error;
    }

    if (error) {
      if (error.code === '42P01' || /does not exist/i.test(error.message || '')) {
        return NextResponse.json({ lessons: [], setupRequired: true });
      }
      throw error;
    }
    return NextResponse.json({ lessons: data || [], member_type: type || null });
  } catch (e) {
    console.error('[lessons] GET error:', e);
    return NextResponse.json({ lessons: [] });
  }
}
