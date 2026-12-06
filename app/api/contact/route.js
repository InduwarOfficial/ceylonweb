import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../lib/supabase';
import { getAdminSession } from '../../../lib/auth';

// POST - Contact Form එකෙන් Message එකක් යවන්න
export async function POST(request) {
  try {
    const { name, email, subject, message } = await request.json();
    if (!name || !email || !message) {
      return NextResponse.json({ error: 'Name, Email සහ Message එක අනිවාර්යයි.' }, { status: 400 });
    }
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('contact_messages').insert({
      name: String(name).trim(),
      email: String(email).trim(),
      subject: String(subject || '').trim(),
      message: String(message).trim(),
    });
    if (error) throw error;
    return NextResponse.json({ success: true, message: 'ස්තුතියි! ඔබේ Message එක ලැබුණා. ඉක්මනින්ම අපි සම්බන්ධ වෙන්නම්.' });
  } catch (err) {
    console.error('Contact error:', err);
    return NextResponse.json({ error: 'Message එක යවන්න බැරි වුණා.' }, { status: 500 });
  }
}

// GET - Admin ට Messages බලන්න
export async function GET(request) {
  if (!getAdminSession(request)) {
    return NextResponse.json({ error: 'Admin login required' }, { status: 401 });
  }
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('contact_messages')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ messages: data });
}
