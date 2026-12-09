export const dynamic = 'force-dynamic';
export const revalidate = 0;

import { NextResponse } from 'next/server';
import { adminDenied } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';

const SECTIONS = ['lessons'];

function cleanUrl(input) {
  const raw = String(input || '').trim();
  if (!raw) return '';
  if (!/^https?:\/\//i.test(raw)) return '';
  return raw;
}

// A YouTube link gives us a free fallback thumbnail.
function youTubeId(url) {
  const m = String(url).match(/(?:youtu\.be\/|\/shorts\/|\/embed\/|[?&]v=)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : '';
}

function youTubeThumb(url) {
  const id = youTubeId(url);
  return id ? `https://i.ytimg.com/vi/${id}/hqdefault.jpg` : '';
}

function normaliseAudience(value) {
  const v = String(value || '').trim().toLowerCase();
  if (v === 'existing' || v === 'new' || v === 'both') return v;
  return 'both';
}

function setupMissing(error) {
  return error && (error.code === '42P01' || /does not exist/i.test(error.message || ''));
}

// Everything the Lessons tab needs in one call: the lessons, every question
// and the replies under them.
export async function GET(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;
  try {
    const supabase = getSupabaseAdmin();
    const [lessons, questions, replies] = await Promise.all([
      supabase.from('lessons').select('*').order('position').order('created_at', { ascending: false }),
      supabase.from('lesson_questions').select('*').order('created_at', { ascending: false }),
      supabase.from('lesson_replies').select('*').order('created_at', { ascending: true }),
    ]);

    if (lessons.error) {
      if (setupMissing(lessons.error)) {
        return NextResponse.json({
          lessons: [],
          questions: [],
          setupRequired: true,
          message: 'Run supabase/INSTALL-ALL.sql to enable lessons.',
        });
      }
      throw lessons.error;
    }

    const repliesById = {};
    (replies.data || []).forEach((r) => {
      (repliesById[r.question_id] = repliesById[r.question_id] || []).push(r);
    });

    return NextResponse.json({
      lessons: lessons.data || [],
      questions: (questions.data || []).map((q) => ({ ...q, replies: repliesById[q.id] || [] })),
    });
  } catch (e) {
    console.error('[admin/lessons] GET error:', e);
    return NextResponse.json({ error: 'Could not load the lessons.' }, { status: 500 });
  }
}

export async function POST(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;
  try {
    const body = await request.json();
    const title = String(body.title || '').trim();
    const youtube_url = cleanUrl(body.youtube_url);
    const thumbnail = String(body.thumbnail || '');

    if (!title) return NextResponse.json({ error: 'Give the lesson a name.' }, { status: 400 });
    if (!youtube_url)
      return NextResponse.json({ error: 'Paste the YouTube link.' }, { status: 400 });
    if (thumbnail && !/^data:image\//.test(thumbnail))
      return NextResponse.json({ error: 'That thumbnail is not an image.' }, { status: 400 });
    if (thumbnail.length > 400000)
      return NextResponse.json({ error: 'That thumbnail is too large.' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const row = {
      title,
      thumbnail: thumbnail || youTubeThumb(youtube_url),
      youtube_url,
      summary: String(body.summary || '').trim().slice(0, 400),
      audience: normaliseAudience(body.audience),
      position: Number(body.position || 0),
      published: body.published === undefined ? true : Boolean(body.published),
    };

    let { data, error } = await supabase.from('lessons').insert(row).select('*').single();

    // older schema: no audience column yet — publish it for everyone
    if (error && /audience/i.test(error.message || '')) {
      const { audience: _omit, ...legacy } = row;
      const retry = await supabase.from('lessons').insert(legacy).select('*').single();
      data = retry.data;
      error = retry.error;
    }

    if (error) {
      if (setupMissing(error))
        return NextResponse.json({ error: 'Run supabase/INSTALL-ALL.sql first.' }, { status: 500 });
      throw error;
    }
    return NextResponse.json({ success: true, lesson: data, message: 'Lesson published.' });
  } catch (e) {
    console.error('[admin/lessons] POST error:', e);
    return NextResponse.json({ error: 'Could not publish that lesson.' }, { status: 500 });
  }
}

export async function PUT(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;
  try {
    const body = await request.json();
    const id = body.id;
    if (!id) return NextResponse.json({ error: 'Missing id.' }, { status: 400 });

    const patch = {};
    if (body.title !== undefined) {
      const title = String(body.title || '').trim();
      if (!title) return NextResponse.json({ error: 'The name cannot be empty.' }, { status: 400 });
      patch.title = title;
    }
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
    if (body.summary !== undefined) patch.summary = String(body.summary || '').slice(0, 400);
    if (body.audience !== undefined) patch.audience = normaliseAudience(body.audience);
    if (body.position !== undefined) patch.position = Number(body.position || 0);
    if (body.published !== undefined) patch.published = Boolean(body.published);

    if (!Object.keys(patch).length)
      return NextResponse.json({ error: 'Nothing to change.' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    let { data, error } = await supabase
      .from('lessons')
      .update(patch)
      .eq('id', id)
      .select('*')
      .single();

    if (error && /audience/i.test(error.message || '')) {
      const { audience: _skip, ...legacy } = patch;
      if (Object.keys(legacy).length) {
        const retry = await supabase.from('lessons').update(legacy).eq('id', id).select('*').single();
        data = retry.data;
        error = retry.error;
      } else {
        error = null;
      }
    }

    if (error) throw error;
    return NextResponse.json({ success: true, lesson: data, message: 'Lesson updated.' });
  } catch (e) {
    console.error('[admin/lessons] PUT error:', e);
    return NextResponse.json({ error: 'Could not update that lesson.' }, { status: 500 });
  }
}

export async function DELETE(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;
  try {
    const id = new URL(request.url).searchParams.get('id');
    if (!id) return NextResponse.json({ error: 'Missing id.' }, { status: 400 });
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('lessons').delete().eq('id', id);
    if (error) throw error;
    return NextResponse.json({ success: true, message: 'Lesson removed.' });
  } catch (e) {
    console.error('[admin/lessons] DELETE error:', e);
    return NextResponse.json({ error: 'Could not remove that lesson.' }, { status: 500 });
  }
}
