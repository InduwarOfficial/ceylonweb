export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { adminDenied } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';

const SECTIONS = ['pdfs'];

// A PDF arrives as base64 from the console. Keep the ceiling well under the
// serverless body limit so an upload never dies halfway through.
const MAX_CHARS = 3_600_000; // ≈ 2.6 MB of PDF

const META =
  'id, title, description, audience, allow_download, file_name, mime_type, size_bytes, position, published, created_at';

function normaliseAudience(value) {
  const v = String(value || '').trim().toLowerCase();
  if (v === 'existing' || v === 'new' || v === 'both') return v;
  return 'both';
}

function setupMissing(error) {
  return (
    error?.code === '42P01' ||
    error?.code === 'PGRST205' ||
    /does not exist|schema cache/i.test(error?.message || '')
  );
}

const SETUP_NOTE =
  'Educational PDFs are not set up yet — run supabase/INSTALL-ALL.sql once.';

// GET — every PDF with its metadata (never the file itself).
export async function GET(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;

  try {
    const supabase = getSupabaseAdmin();
    let { data, error } = await supabase
      .from('education_pdfs')
      .select(META)
      .order('position', { ascending: true })
      .order('created_at', { ascending: false });

    // older schema: no allow_download column yet
    if (error && /allow_download/i.test(error.message || '')) {
      const retry = await supabase
        .from('education_pdfs')
        .select(
          'id, title, description, audience, file_name, mime_type, size_bytes, position, published, created_at'
        )
        .order('position', { ascending: true })
        .order('created_at', { ascending: false });
      data = (retry.data || []).map((p) => ({ ...p, allow_download: true }));
      error = retry.error;
    }

    if (error) {
      if (setupMissing(error)) return NextResponse.json({ pdfs: [], setupRequired: true, message: SETUP_NOTE });
      throw error;
    }
    return NextResponse.json({ pdfs: data || [] });
  } catch (e) {
    console.error('[admin/pdfs] GET error:', e);
    return NextResponse.json({ error: 'Could not load the PDF library.' }, { status: 500 });
  }
}

// POST — publish a new PDF.
export async function POST(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;

  try {
    const body = await request.json();
    const title = String(body.title || '').trim();
    const file = String(body.file_data || '').trim();

    if (!title) return NextResponse.json({ error: 'Give the PDF a name.' }, { status: 400 });
    if (!file) return NextResponse.json({ error: 'Choose a PDF file first.' }, { status: 400 });
    if (!/^data:application\/pdf;base64,|^[A-Za-z0-9+/=\s]+$/.test(file))
      return NextResponse.json({ error: 'That does not look like a PDF.' }, { status: 400 });

    const base64 = file.replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
    if (base64.length > MAX_CHARS)
      return NextResponse.json(
        { error: 'That PDF is too large. Please keep it under 2.5 MB.' },
        { status: 413 }
      );

    const supabase = getSupabaseAdmin();
    const row = {
        title: title.slice(0, 140),
        description: String(body.description || '').slice(0, 600),
        audience: normaliseAudience(body.audience),
        file_name: String(body.file_name || 'ceylontraders.pdf').slice(0, 160),
        mime_type: 'application/pdf',
        size_bytes: Number(body.size_bytes) || Math.round(base64.length * 0.75),
        file_data: base64,
        position: Number(body.position) || 0,
        published: body.published === undefined ? true : !!body.published,
        allow_download: body.allow_download === undefined ? true : !!body.allow_download,
      };

    let { data, error } = await supabase.from('education_pdfs').insert(row).select(META).single();

    if (error && /allow_download/i.test(error.message || '')) {
      const { allow_download: _omit, ...legacy } = row;
      const retry = await supabase.from('education_pdfs').insert(legacy).select(META).single();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      if (setupMissing(error)) return NextResponse.json({ error: SETUP_NOTE }, { status: 500 });
      throw error;
    }

    return NextResponse.json({ success: true, pdf: data, message: 'PDF published for your members.' });
  } catch (e) {
    console.error('[admin/pdfs] POST error:', e);
    return NextResponse.json({ error: 'Could not save that PDF.' }, { status: 500 });
  }
}

// PUT — edit the wording, change who sees it, hide it, or replace the file.
export async function PUT(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;

  try {
    const body = await request.json();
    const id = String(body.id || '').trim();
    if (!id) return NextResponse.json({ error: 'Which PDF?' }, { status: 400 });

    const patch = {};
    if (body.title !== undefined) patch.title = String(body.title).trim().slice(0, 140);
    if (body.description !== undefined) patch.description = String(body.description).slice(0, 600);
    if (body.audience !== undefined) patch.audience = normaliseAudience(body.audience);
    if (body.published !== undefined) patch.published = !!body.published;
    if (body.allow_download !== undefined) patch.allow_download = !!body.allow_download;
    if (body.position !== undefined) patch.position = Number(body.position) || 0;

    if (body.file_data) {
      const base64 = String(body.file_data).replace(/^data:[^;]+;base64,/, '').replace(/\s+/g, '');
      if (base64.length > MAX_CHARS)
        return NextResponse.json(
          { error: 'That PDF is too large. Please keep it under 2.5 MB.' },
          { status: 413 }
        );
      patch.file_data = base64;
      patch.file_name = String(body.file_name || 'ceylontraders.pdf').slice(0, 160);
      patch.mime_type = 'application/pdf';
      patch.size_bytes = Number(body.size_bytes) || Math.round(base64.length * 0.75);
    }

    if (!Object.keys(patch).length)
      return NextResponse.json({ error: 'Nothing to change.' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    let { data, error } = await supabase
      .from('education_pdfs')
      .update(patch)
      .eq('id', id)
      .select(META)
      .single();

    // an older database has no allow_download column — save the rest and say so
    if (error && /allow_download/i.test(error.message || '')) {
      const { allow_download: _skip, ...legacy } = patch;
      if (!Object.keys(legacy).length) {
        return NextResponse.json({ error: SETUP_NOTE }, { status: 500 });
      }
      const retry = await supabase.from('education_pdfs').update(legacy).eq('id', id).select(META).single();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      if (setupMissing(error)) return NextResponse.json({ error: SETUP_NOTE }, { status: 500 });
      throw error;
    }

    return NextResponse.json({
      success: true,
      pdf: data,
      message: patch.file_data ? 'New file is live for members.' : 'PDF updated.',
    });
  } catch (e) {
    console.error('[admin/pdfs] PUT error:', e);
    return NextResponse.json({ error: 'Could not update that PDF.' }, { status: 500 });
  }
}

// DELETE — remove it for good.
export async function DELETE(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;

  try {
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Which PDF?' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('education_pdfs').delete().eq('id', id);
    if (error) {
      if (setupMissing(error)) return NextResponse.json({ error: SETUP_NOTE }, { status: 500 });
      throw error;
    }
    return NextResponse.json({ success: true, message: 'PDF removed.' });
  } catch (e) {
    console.error('[admin/pdfs] DELETE error:', e);
    return NextResponse.json({ error: 'Could not remove that PDF.' }, { status: 500 });
  }
}
