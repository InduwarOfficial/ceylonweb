export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getMemberSession } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';

// Streams one PDF to a signed-in member. The file stays inside the site: the
// browser opens it in the built-in viewer, and ?download=1 saves it instead.
export async function GET(request) {
  const session = getMemberSession(request);
  if (!session) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

  const { searchParams } = new URL(request.url);
  const id = searchParams.get('id');
  const asDownload = searchParams.get('download') === '1';
  if (!id) return NextResponse.json({ error: 'Which PDF?' }, { status: 400 });

  try {
    const supabase = getSupabaseAdmin();

    const { data: pdf, error } = await supabase
      .from('education_pdfs')
      .select('id, title, description, audience, file_name, mime_type, published, file_data')
      .eq('id', id)
      .maybeSingle();

    if (error) throw error;
    if (!pdf) return NextResponse.json({ error: 'That PDF is gone.' }, { status: 404 });
    if (!pdf.published) return NextResponse.json({ error: 'That PDF is not available.' }, { status: 403 });

    // who is asking — existing members and new members get different files
    if (pdf.audience !== 'both') {
      const { data: member } = await supabase
        .from('members')
        .select('member_type')
        .eq('id', session.memberId)
        .maybeSingle();
      const type = member?.member_type === 'new' ? 'new' : 'existing';
      if (type !== pdf.audience) {
        return NextResponse.json({ error: 'This PDF is not for your account.' }, { status: 403 });
      }
    }

    const bytes = Buffer.from(String(pdf.file_data || ''), 'base64');
    const safeName = String(pdf.file_name || 'ceylontraders.pdf').replace(/[^\w.\- ()]/g, '');

    return new NextResponse(bytes, {
      status: 200,
      headers: {
        'Content-Type': pdf.mime_type || 'application/pdf',
        'Content-Length': String(bytes.length),
        'Content-Disposition': `${asDownload ? 'attachment' : 'inline'}; filename="${safeName}"`,
        'Cache-Control': 'private, max-age=0, must-revalidate',
      },
    });
  } catch (e) {
    console.error('[pdfs/file] GET error:', e);
    return NextResponse.json({ error: 'Could not open that PDF.' }, { status: 500 });
  }
}
