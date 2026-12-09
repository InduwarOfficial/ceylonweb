export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getMemberSession } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';

// A member opened a PDF — remember it, so the "new" dot goes away for good.
export async function POST(request) {
  const session = getMemberSession(request);
  if (!session) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

  try {
    const body = await request.json();
    const pdfId = String(body.id || '').trim();
    if (!pdfId) return NextResponse.json({ error: 'Which PDF?' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from('pdf_reads')
      .upsert(
        { pdf_id: pdfId, member_id: session.memberId },
        { onConflict: 'pdf_id,member_id', ignoreDuplicates: true }
      );

    if (error && !/duplicate|conflict/i.test(error.message || '')) throw error;

    return NextResponse.json({ success: true });
  } catch (e) {
    console.error('[pdfs/seen] POST error:', e);
    return NextResponse.json({ success: false }, { status: 200 });
  }
}
