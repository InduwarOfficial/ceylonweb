export const dynamic = 'force-dynamic';
export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getMemberSession } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';

// A member's own questions for one lesson, plus the admin's replies.
export async function GET(request) {
  const session = getMemberSession(request);
  if (!session) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

  const lessonId = new URL(request.url).searchParams.get('lesson');
  if (!lessonId) return NextResponse.json({ thread: [] });

  try {
    const supabase = getSupabaseAdmin();
    const { data: questions, error } = await supabase
      .from('lesson_questions')
      .select('id, body, created_at, lesson_id')
      .eq('lesson_id', lessonId)
      .eq('member_id', session.memberId)
      .order('created_at', { ascending: true });

    if (error) {
      if (error.code === '42P01' || /does not exist/i.test(error.message || '')) {
        return NextResponse.json({ thread: [], setupRequired: true });
      }
      throw error;
    }
    if (!questions?.length) return NextResponse.json({ thread: [] });

    const { data: replies } = await supabase
      .from('lesson_replies')
      .select('id, question_id, author_name, body, created_at')
      .in('question_id', questions.map((q) => q.id))
      .order('created_at', { ascending: true });

    const byQuestion = {};
    (replies || []).forEach((r) => {
      (byQuestion[r.question_id] = byQuestion[r.question_id] || []).push(r);
    });

    return NextResponse.json({
      thread: questions.map((q) => ({ ...q, replies: byQuestion[q.id] || [] })),
    });
  } catch (e) {
    console.error('[lessons/thread] GET error:', e);
    return NextResponse.json({ thread: [] });
  }
}

// Ask a question about a lesson.
export async function POST(request) {
  const session = getMemberSession(request);
  if (!session) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

  try {
    const body = await request.json();
    const lessonId = String(body.lesson_id || '').trim();
    const text = String(body.body || '').trim();
    if (!lessonId) return NextResponse.json({ error: 'Which lesson?' }, { status: 400 });
    if (text.length < 4)
      return NextResponse.json({ error: 'Write your question first.' }, { status: 400 });
    if (text.length > 1200)
      return NextResponse.json({ error: 'That question is too long.' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('lesson_questions')
      .insert({
        lesson_id: lessonId,
        member_id: session.memberId,
        member_name: session.name || '',
        member_email: session.email || '',
        body: text,
      })
      .select('id, body, created_at, lesson_id')
      .single();

    if (error) {
      if (error.code === '42P01' || /does not exist/i.test(error.message || '')) {
        return NextResponse.json(
          { error: 'Lessons are not set up yet — run supabase/INSTALL-ALL.sql.' },
          { status: 500 }
        );
      }
      throw error;
    }

    return NextResponse.json({ success: true, question: data, message: 'Question sent to the team.' });
  } catch (e) {
    console.error('[lessons/thread] POST error:', e);
    return NextResponse.json({ error: 'Could not send your question.' }, { status: 500 });
  }
}
