export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getMemberSession } from '../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../lib/supabase';
import { checkEmailAccess } from '../../../../lib/memberAccess';

// A member's own conversation for one lesson: their question, the team's
// answers, and anything the member added afterwards — read as one comment
// thread, oldest first.
export async function GET(request) {
  const session = getMemberSession(request);
  if (!session) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

  const lessonId = new URL(request.url).searchParams.get('lesson');
  if (!lessonId) return NextResponse.json({ thread: [] });

  try {
    const supabase = getSupabaseAdmin();

    // ROUND 60 — the thread lives inside the lesson, so it is gated too
    const access = await checkEmailAccess(supabase, session.memberId);
    if (access.locked) {
      return NextResponse.json(
        { thread: [], locked: true, reason: 'email_unverified', error: access.message },
        { status: 403 }
      );
    }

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
      .select('id, question_id, author, author_name, body, created_at')
      .in('question_id', questions.map((q) => q.id))
      .order('created_at', { ascending: true });

    const byQuestion = {};
    (replies || []).forEach((r) => {
      (byQuestion[r.question_id] = byQuestion[r.question_id] || []).push({
        ...r,
        author: r.author === 'admin' ? 'admin' : 'member',
      });
    });

    return NextResponse.json({
      thread: questions.map((q) => ({ ...q, replies: byQuestion[q.id] || [] })),
    });
  } catch (e) {
    console.error('[lessons/thread] GET error:', e);
    return NextResponse.json({ thread: [] });
  }
}

// Two things land here:
//   { lesson_id, body }                 → a brand-new question about a lesson
//   { lesson_id, question_id, body }    → a follow-up comment on the member's
//                                         own question thread (comment reply)
export async function POST(request) {
  const session = getMemberSession(request);
  if (!session) return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });

  try {
    const payload = await request.json();
    const lessonId = String(payload.lesson_id || '').trim();
    const questionId = String(payload.question_id || '').trim();
    const text = String(payload.body || '').trim();
    if (!lessonId) return NextResponse.json({ error: 'Which lesson?' }, { status: 400 });
    if (text.length < 2)
      return NextResponse.json({ error: 'Write your message first.' }, { status: 400 });
    if (text.length > 1200)
      return NextResponse.json({ error: 'That message is too long.' }, { status: 400 });

    const supabase = getSupabaseAdmin();

    // ROUND 60 — questions come from members whose email is confirmed
    const access = await checkEmailAccess(supabase, session.memberId);
    if (access.locked) {
      return NextResponse.json(
        { error: access.message, locked: true, reason: 'email_unverified' },
        { status: 403 }
      );
    }

    /* ---- a follow-up comment inside an existing thread ---- */
    if (questionId) {
      const { data: question, error: qErr } = await supabase
        .from('lesson_questions')
        .select('id, member_id, lesson_id')
        .eq('id', questionId)
        .single();

      if (qErr || !question) {
        return NextResponse.json({ error: 'That question is gone.' }, { status: 404 });
      }
      if (String(question.member_id) !== String(session.memberId)) {
        return NextResponse.json({ error: 'That is not your question.' }, { status: 403 });
      }

      const { data, error } = await supabase
        .from('lesson_replies')
        .insert({
          question_id: question.id,
          author: 'member',
          author_name: session.name || 'Member',
          body: text,
        })
        .select('id, question_id, author, author_name, body, created_at')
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

      return NextResponse.json({
        success: true,
        reply: { ...data, author: 'member' },
        message: 'Sent to the team.',
      });
    }

    /* ---- a new question ---- */
    if (text.length < 4)
      return NextResponse.json({ error: 'Write your question first.' }, { status: 400 });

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
    return NextResponse.json({ error: 'Could not send your message.' }, { status: 500 });
  }
}
