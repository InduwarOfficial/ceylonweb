import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../lib/supabase';

// GET — public feedback list
export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('feedbacks')
      .select('id, name, rating, message, created_at')
      .order('created_at', { ascending: false })
      .limit(12);
    if (error) throw error;
    return NextResponse.json({ feedbacks: data });
  } catch {
    return NextResponse.json({ feedbacks: [] });
  }
}

// POST — submit feedback
export async function POST(request) {
  try {
    const { name, email, rating, message } = await request.json();
    if (!name || !email || !message) {
      return NextResponse.json(
        { error: 'Name, email and message are required.' },
        { status: 400 }
      );
    }
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('feedbacks').insert({
      name: String(name).trim(),
      email: String(email).trim(),
      rating: Math.min(5, Math.max(1, parseInt(rating || '5', 10))),
      message: String(message).trim(),
    });
    if (error) throw error;
    return NextResponse.json({ success: true, message: 'Thank you — your feedback was received.' });
  } catch (err) {
    console.error('Feedback error:', err);
    return NextResponse.json({ error: 'Could not send your feedback.' }, { status: 500 });
  }
}
