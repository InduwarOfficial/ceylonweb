export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getMemberSession } from '../../../lib/auth';
import { getSupabaseAdmin } from '../../../lib/supabase';

// The PDFs a signed-in member is allowed to see: the admin can send a file to
// existing members, to new members, or to both.
export async function GET(request) {
  const session = getMemberSession(request);
  if (!session) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

  try {
    const supabase = getSupabaseAdmin();

    const { data: member } = await supabase
      .from('members')
      .select('member_type')
      .eq('id', session.memberId)
      .maybeSingle();

    const type = member?.member_type === 'new' ? 'new' : 'existing';
    const wanted = type === 'new' ? ['new', 'both'] : ['existing', 'both'];

    const { data, error } = await supabase
      .from('education_pdfs')
      .select('id, title, description, audience, file_name, size_bytes, created_at')
      .eq('published', true)
      .in('audience', wanted)
      .order('position', { ascending: true })
      .order('created_at', { ascending: false });

    if (error) {
      if (error.code === '42P01' || /does not exist|schema cache/i.test(error.message || '')) {
        return NextResponse.json({ pdfs: [], setupRequired: true });
      }
      throw error;
    }

    return NextResponse.json({ pdfs: data || [], member_type: type });
  } catch (e) {
    console.error('[pdfs] GET error:', e);
    return NextResponse.json({ pdfs: [] });
  }
}
