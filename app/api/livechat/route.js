import { NextResponse } from 'next/server';
import crypto from 'crypto';
import { getSupabaseAdmin } from '../../../lib/supabase';
import { getMemberSession } from '../../../lib/auth';
import { sendLiveChatNotification } from '../../../lib/mailer';

function token() {
  return crypto.randomBytes(18).toString('hex');
}

function isEmail(value) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
}

async function loadSession(supabase, id, tokenValue) {
  const { data, error } = await supabase
    .from('chat_sessions')
    .select('id, name, email, reason, status, created_at, closed_at')
    .eq('id', id)
    .maybeSingle();
  if (error || !data) return null;

  const { data: row } = await supabase
    .from('chat_sessions')
    .select('token')
    .eq('id', id)
    .single();

  if (!row || row.token !== tokenValue) return null;
  return data;
}

async function messages(supabase, id) {
  const { data } = await supabase
    .from('chat_messages')
    .select('id, sender, body, created_at')
    .eq('session_id', id)
    .order('created_at', { ascending: true });
  return data || [];
}

// GET /api/livechat?id=...&token=... — poll the conversation
export async function GET(request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get('id');
    const t = searchParams.get('token');
    if (!id || !t) return NextResponse.json({ error: 'Missing session.' }, { status: 400 });

    const supabase = getSupabaseAdmin();
    const session = await loadSession(supabase, id, t);
    if (!session) return NextResponse.json({ error: 'Chat not found.' }, { status: 404 });

    return NextResponse.json({
      session: { id: session.id, status: session.status, name: session.name },
      messages: await messages(supabase, id),
    });
  } catch (err) {
    console.error('[livechat] GET error:', err);
    return NextResponse.json({ error: 'Could not load the chat.' }, { status: 500 });
  }
}

// POST — create a session, or send a message inside it
export async function POST(request) {
  try {
    const body = await request.json();
    const supabase = getSupabaseAdmin();

    /* ---------------- open a new chat ---------------- */
    if (body.action === 'create') {
      const name = String(body.name || '').trim();
      const email = String(body.email || '').trim();
      const reason = String(body.reason || '').trim();

      if (name.length < 2) {
        return NextResponse.json({ error: 'Please enter your name.' }, { status: 400 });
      }
      if (!isEmail(email)) {
        return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
      }
      if (reason.length < 3) {
        return NextResponse.json({ error: 'Please tell us the reason.' }, { status: 400 });
      }

      const { data: settings } = await supabase
        .from('site_settings')
        .select('livechat_online')
        .eq('id', 1)
        .single();

      if (settings && settings.livechat_online === false) {
        return NextResponse.json(
          { error: 'Live chat is offline right now. Please message us on WhatsApp.' },
          { status: 503 }
        );
      }

      // If this browser already has an open chat for the same email, reuse it.
      const sessionToken = token();
      const memberSession = getMemberSession(request);

      const { data, error } = await supabase
        .from('chat_sessions')
        .insert({
          token: sessionToken,
          name,
          email,
          reason,
          status: 'open',
          member_id: memberSession?.memberId || null,
        })
        .select('id, status, created_at')
        .single();

      if (error) throw error;

      await supabase.from('chat_messages').insert({
        session_id: data.id,
        sender: 'system',
        body: `Chat opened — ${reason}`,
      });

      // Email the admin (result is logged, never blocks the visitor)
      const mail = await sendLiveChatNotification({
        name,
        email,
        reason,
        sessionId: data.id,
      });

      return NextResponse.json({
        session: { id: data.id, token: sessionToken, status: data.status },
        mailed: mail.sent,
        message: 'Our team has been notified and will reply here shortly.',
      });
    }

    /* ---------------- send a message ---------------- */
    if (body.action === 'message') {
      const { id, token: t, text } = body;
      const clean = String(text || '').trim();
      if (!id || !t) return NextResponse.json({ error: 'Missing session.' }, { status: 400 });
      if (!clean) return NextResponse.json({ error: 'Empty message.' }, { status: 400 });
      if (clean.length > 2000) {
        return NextResponse.json({ error: 'That message is too long.' }, { status: 400 });
      }

      const session = await loadSession(supabase, id, t);
      if (!session) return NextResponse.json({ error: 'Chat not found.' }, { status: 404 });

      if (session.status === 'closed') {
        return NextResponse.json(
          {
            error: 'This chat has been closed by our team. You can start a new chat or talk to the assistant.',
            code: 'CLOSED',
          },
          { status: 409 }
        );
      }

      const { error } = await supabase.from('chat_messages').insert({
        session_id: id,
        sender: 'member',
        body: clean,
      });
      if (error) throw error;

      await supabase
        .from('chat_sessions')
        .update({ updated_at: new Date().toISOString() })
        .eq('id', id);

      return NextResponse.json({ success: true, messages: await messages(supabase, id) });
    }

    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (err) {
    console.error('[livechat] POST error:', err);
    return NextResponse.json({ error: 'Could not complete that request.' }, { status: 500 });
  }
}
