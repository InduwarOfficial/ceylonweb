export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { adminDenied } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';

const SECTIONS = ['guides'];

function cleanUrl(input) {
  const raw = String(input || '').trim();
  if (!raw) return '';
  if (!/^https?:\/\//i.test(raw)) return '';
  return raw;
}

// A YouTube id gives us a decent fallback thumbnail if the admin
// forgets to upload one.
function youTubeThumb(url) {
  const m = String(url).match(
    /(?:youtu\.be\/|\/shorts\/|\/embed\/|[?&]v=)([A-Za-z0-9_-]{6,})/
  );
  return m ? `https://i.ytimg.com/vi/${m[1]}/hqdefault.jpg` : '';
}

export async function GET(request) {
  if (adminDenied(request, SECTIONS)) return adminDenied(request, SECTIONS);
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('guide_videos')
      .select('*')
      .order('position', { ascending: true })
      .order('created_at', { ascending: true });

    if (error) {
      if (error.code === '42P01' || /does not exist/i.test(error.message || '')) {
        return NextResponse.json({
          guides: [],
          setupRequired: true,
          message: 'Run supabase/guides.sql to enable this section.',
        });
      }
      throw error;
    }
    return NextResponse.json({ guides: data || [] });
  } catch (e) {
    console.error('[admin/guides] GET error:', e);
    return NextResponse.json({ error: 'Could not load the guides.' }, { status: 500 });
  }
}

export async function POST(request) {
  if (adminDenied(request, SECTIONS)) return adminDenied(request, SECTIONS);
  try {
    const body = await request.json();
    const platform = String(body.platform || '').trim();
    const title = String(body.title || '').trim();
    const youtube_url = cleanUrl(body.youtube_url);
    const thumbnail = String(body.thumbnail || '');

    if (!platform) return NextResponse.json({ error: 'Choose a platform.' }, { status: 400 });
    if (!youtube_url)
      return NextResponse.json({ error: 'Paste the YouTube link.' }, { status: 400 });
    if (thumbnail && !/^data:image\//.test(thumbnail))
      return NextResponse.json({ error: 'That thumbnail is not an image.' }, { status: 400 });
    if (thumbnail.length > 400000)
      return NextResponse.json({ error: 'That thumbnail is too large.' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('guide_videos')
      .insert({
        platform,
        title: title || `${platform} account setup`,
        thumbnail: thumbnail || youTubeThumb(youtube_url),
        youtube_url,
        position: Number(body.position || 0),
      })
      .select('*')
      .single();

    if (error) {
      if (/does not exist/i.test(error.message || ''))
        return NextResponse.json({ error: 'Run supabase/guides.sql first.' }, { status: 500 });
      throw error;
    }
    return NextResponse.json({ success: true, guide: data, message: 'Video added.' });
  } catch (e) {
    console.error('[admin/guides] POST error:', e);
    return NextResponse.json({ error: 'Could not add that video.' }, { status: 500 });
  }
}

export async function PUT(request) {
  if (adminDenied(request, SECTIONS)) return adminDenied(request, SECTIONS);
  try {
    const body = await request.json();
    const id = body.id;
    if (!id) return NextResponse.json({ error: 'Missing id.' }, { status: 400 });

    const patch = {};
    if (body.platform !== undefined) patch.platform = String(body.platform || '').trim();
    if (body.title !== undefined) patch.title = String(body.title || '').trim();
    if (body.youtube_url !== undefined) {
      const url = cleanUrl(body.youtube_url);
      if (!url) return NextResponse.json({ error: 'That link is not valid.' }, { status: 400 });
      patch.youtube_url = url;
    }
    if (body.thumbnail !== undefined) {
      const thumb = String(body.thumbnail || '');
      if (thumb && !/^data:image\//.test(thumb))
        return NextResponse.json({ error: 'That thumbnail is not an image.' }, { status: 400 });
      if (thumb.length > 400000)
        return NextResponse.json({ error: 'That thumbnail is too large.' }, { status: 400 });
      patch.thumbnail = thumb;
    }
    if (body.position !== undefined) patch.position = Number(body.position || 0);
    if (body.clicks !== undefined) patch.clicks = Math.max(0, Number(body.clicks) || 0);

    if (!Object.keys(patch).length)
      return NextResponse.json({ error: 'Nothing to change.' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('guide_videos')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();

    if (error) throw error;
    return NextResponse.json({ success: true, guide: data, message: 'Video updated.' });
  } catch (e) {
    console.error('[admin/guides] PUT error:', e);
    return NextResponse.json({ error: 'Could not update that video.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  if (adminDenied(request, SECTIONS)) return adminDenied(request, SECTIONS);
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id.' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('guide_videos').delete().eq('id', id);
    if (error) throw error;
    return NextResponse.json({ success: true, message: 'Video removed.' });
  } catch (e) {
    console.error('[admin/guides] DELETE error:', e);
    return NextResponse.json({ error: 'Could not remove that video.' }, { status: 500 });
  }
}
