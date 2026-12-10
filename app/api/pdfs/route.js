export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getMemberSession } from '../../../lib/auth';
import { getSupabaseAdmin } from '../../../lib/supabase';
import { checkEmailAccess } from '../../../lib/memberAccess';

// The PDFs a signed-in member is allowed to see: the admin can send a file to
// existing members, to new members, or to both.
export async function GET(request) {
  const session = getMemberSession(request);
  if (!session) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

  try {
    const supabase = getSupabaseAdmin();

    // ROUND 60 — an unconfirmed email keeps the library shut
    const access = await checkEmailAccess(supabase, session.memberId);
    if (access.locked) {
      return NextResponse.json({
        pdfs: [],
        total: 0,
        locked: true,
        reason: 'email_unverified',
        email: access.email,
        message: access.message,
      });
    }

    const { data: member } = await supabase
      .from('members')
      .select('member_type')
      .eq('id', session.memberId)
      .maybeSingle();

    const type = member?.member_type === 'new' ? 'new' : 'existing';
    const wanted = type === 'new' ? ['new', 'both'] : ['existing', 'both'];

    const COLUMNS =
      'id, title, description, audience, allow_download, file_name, size_bytes, created_at';

    let { data, error } = await supabase
      .from('education_pdfs')
      .select(COLUMNS)
      .eq('published', true)
      .in('audience', wanted)
      .order('position', { ascending: true })
      .order('created_at', { ascending: false });

    // an older database without the download switch still works — every PDF
    // simply stays downloadable until supabase/INSTALL-ALL.sql is run again
    if (error && /allow_download/i.test(error.message || '')) {
      const retry = await supabase
        .from('education_pdfs')
        .select('id, title, description, audience, file_name, size_bytes, created_at')
        .eq('published', true)
        .in('audience', wanted)
        .order('position', { ascending: true })
        .order('created_at', { ascending: false });
      data = (retry.data || []).map((p) => ({ ...p, allow_download: true }));
      error = retry.error;
    }

    if (error) {
      if (error.code === '42P01' || /does not exist|schema cache/i.test(error.message || '')) {
        return NextResponse.json({ pdfs: [], setupRequired: true });
      }
      throw error;
    }

    // which of these has this member already opened?
    let readIds = new Set();
    if (data?.length) {
      const { data: reads } = await supabase
        .from('pdf_reads')
        .select('pdf_id')
        .eq('member_id', session.memberId)
        .in('pdf_id', data.map((p) => p.id));
      readIds = new Set((reads || []).map((r) => r.pdf_id));
    }

    // a row with no title or no file cannot be opened, so it must never
    // light up the “new” badge in the dashboard bar
    const usable = (data || []).filter((p) => p && p.title && p.file_name);

    return NextResponse.json({
      pdfs: usable.map((p) => ({ ...p, is_new: !readIds.has(p.id) })),
      total: usable.length,
      member_type: type,
    });
  } catch (e) {
    console.error('[pdfs] GET error:', e);
    return NextResponse.json({ pdfs: [] });
  }
}
