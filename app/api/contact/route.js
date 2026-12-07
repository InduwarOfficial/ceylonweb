import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../lib/supabase';
import { getAdminSession } from '../../../lib/auth';
import { sendContactNotification } from '../../../lib/mailer';

// POST — send a contact message
export async function POST(request) {
  try {
    const { name, email, subject, message } = await request.json();
    if (!name || !email || !message) {
      return NextResponse.json(
        { error: 'Name, email and message are required.' },
        { status: 400 }
      );
    }
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('contact_messages').insert({
      name: String(name).trim(),
      email: String(email).trim(),
      subject: String(subject || '').trim(),
      message: String(message).trim(),
    });
    if (error) throw error;

    // Email a copy straight to the admin inbox (never blocks the visitor).
    let mailed = false;
    try {
      const result = await sendContactNotification({
        name: String(name).trim(),
        email: String(email).trim(),
        subject: String(subject || '').trim(),
        message: String(message).trim(),
      });
      mailed = !!result.sent;
    } catch (mailErr) {
      console.error('Contact email failed:', mailErr.message);
    }

    return NextResponse.json({
      success: true,
      mailed,
      message: mailed
        ? 'Thank you — your message was received and emailed to our team. We will get back to you shortly.'
        : 'Thank you — your message was received. We will get back to you shortly.',
    });
  } catch (err) {
    console.error('Contact error:', err);
    return NextResponse.json({ error: 'Could not send your message.' }, { status: 500 });
  }
}

// GET — admin view of messages
export async function GET(request) {
  if (!getAdminSession(request)) {
    return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
  }
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ messages: data });
}
