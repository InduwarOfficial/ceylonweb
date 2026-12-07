export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabase';
import { adminDenied } from '../../../../lib/auth';

function unauthorized() {
  return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
}

// GET — list every chat session, or the messages of one session
export async function GET(request) {
  if (adminDenied(request, ['livechats'])) return adminDenied(request, ['livechats']);

  try {
    const supabase = getSupabaseAdmin();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');

    if (id) {
      const { data: session, error } = await supabase
        .from('chat_sessions')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error) throw error;
      if (!session) return NextResponse.json({ error: 'Chat not found.' }, { status: 404 });

      const { data: messages } = await supabase
        .from('chat_messages')
        .select('id, sender, body, created_at')
        .eq('session_id', id)
        .order('created_at', { ascending: true });

      return NextResponse.json({ session, messages: messages || [] });
    }

    const { data: sessions, error } = await supabase
      .from('chat_sessions')
      .select('id, name, email, reason, status, created_at, updated_at, closed_at')
      .order('updated_at', { ascending: false })
      .limit(100);
    if (error) throw error;

    // Attach the last message so the list is readable at a glance
    const withLast = await Promise.all(
      (sessions || []).map(async (s) => {
        const { data: last } = await supabase
          .from('chat_messages')
          .select('body, sender, created_at')
          .eq('session_id', s.id)
          .order('created_at', { ascending: false })
          .limit(1);
        return { ...s, last_message: last?.[0]?.body || '', last_sender: last?.[0]?.sender || '' };
      })
    );

    return NextResponse.json({ sessions: withLast });
  } catch (err) {
    console.error('[admin/livechat] GET error:', err);
    return NextResponse.json({ error: 'Could not load live chats.' }, { status: 500 });
  }
}

// POST — reply, close, or reopen a chat
export async function POST(request) {
  if (adminDenied(request, ['livechats'])) return adminDenied(request, ['livechats']);

  try {
    const body = await request.json();
    const supabase = getSupabaseAdmin();
    const { action, id } = body;
    if (!id) return NextResponse.json({ error: 'Missing chat id.' }, { status: 400 });

    if (action === 'reply') {
      const text = String(body.text || '').trim();
      if (!text) return NextResponse.json({ error: 'Write a reply first.' }, { status: 400 });

      const { data: session } = await supabase
        .from('chat_sessions')
        .select('status')
        .eq('id', id)
        .maybeSingle();
      if (!session) return NextResponse.json({ error: 'Chat not found.' }, { status: 404 });
      if (session.status === 'closed') {
        return NextResponse.json(
          { error: 'This chat is closed. Reopen it before replying.' },
          { status: 409 }
        );
      }

      const { error } = await supabase
        .from('chat_messages')
        .insert({ session_id: id, sender: 'admin', body: text });
      if (error) throw error;

      await supabase
        .from('chat_sessions')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', id);

      return NextResponse.json({ success: true });
    }

    if (action === 'close') {
      const { error } = await supabase
        .from('chat_sessions')
        .update({ status: 'closed', closed_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;

      await supabase.from('chat_messages').insert({
        session_id: id,
        sender: 'system',
        body: 'This chat was closed by our team. You can start a new chat or talk to the assistant at any time.',
      });

      return NextResponse.json({ success: true, message: 'Chat closed.' });
    }

    if (action === 'delete') {
      // wipe the conversation, then the session itself
      const { error: msgErr } = await supabase
        .from('chat_messages')
        .delete()
        .eq('session_id', id);
      if (msgErr) throw msgErr;

      const { error: sesErr } = await supabase.from('chat_sessions').delete().eq('id', id);
      if (sesErr) throw sesErr;

      return NextResponse.json({ success: true, message: 'Chat deleted.' });
    }

    if (action === 'reopen') {
      const { error } = await supabase
        .from('chat_sessions')
        .update({ status: 'open', closed_at: null, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;

      await supabase.from('chat_messages').insert({
        session_id: id,
        sender: 'system',
        body: 'Chat reopened by our team.',
      });

      return NextResponse.json({ success: true, message: 'Chat reopened.' });
    }

    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (err) {
    console.error('[admin/livechat] POST error:', err);
    return NextResponse.json({ error: 'Could not complete that action.' }, { status: 500 });
  }
}
