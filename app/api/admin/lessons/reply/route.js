export const dynamic = 'force-dynamic';
export const revalidate = 0;

import { NextResponse } from 'next/server';
import { adminDenied } from '../../../../../lib/auth';
import { getSupabaseAdmin } from '../../../../../lib/supabase';

const SECTIONS = ['lessons'];

// The admin answers a member's question about a lesson.
export async function POST(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;
  try {
    const body = await request.json();
    const questionId = body.question_id;
    const text = String(body.body || '').trim();
    if (!questionId) return NextResponse.json({ error: 'Which question?' }, { status: 400 });
    if (!text) return NextResponse.json({ error: 'Write a reply first.' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('lesson_replies')
      .insert({
        question_id: questionId,
        author: 'admin',
        author_name: String(body.author_name || 'CeylonTraders').slice(0, 60),
        body: text.slice(0, 2000),
      })
      .select('*')
      .single();

    if (error) throw error;
    return NextResponse.json({ success: true, reply: data, message: 'Reply sent to the member.' });
  } catch (e) {
    console.error('[admin/lessons/reply] POST error:', e);
    return NextResponse.json({ error: 'Could not send that reply.' }, { status: 500 });
  }
}

// Remove a question (and its replies) or a single reply.
export async function DELETE(request) {
  const denied = adminDenied(request, SECTIONS);
  if (denied) return denied;
  try {
    const { searchParams } = new URL(request.url);
    const questionId = searchParams.get('question');
    const replyId = searchParams.get('reply');
    if (!questionId && !replyId)
      return NextResponse.json({ error: 'Nothing to remove.' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    if (replyId) {
      const { error } = await supabase.from('lesson_replies').delete().eq('id', replyId);
      if (error) throw error;
      return NextResponse.json({ success: true, message: 'Reply removed.' });
    }
    const { error } = await supabase.from('lesson_questions').delete().eq('id', questionId);
    if (error) throw error;
    return NextResponse.json({ success: true, message: 'Question removed.' });
  } catch (e) {
    console.error('[admin/lessons/reply] DELETE error:', e);
    return NextResponse.json({ error: 'Could not remove that.' }, { status: 500 });
  }
}
