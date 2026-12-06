import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../lib/supabase';

// GET - Feedbacks පෙන්නන්න (Home Page එකේ)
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

// POST - අලුත් Feedback එකක් දාන්න
export async function POST(request) {
  try {
    const { name, email, rating, message } = await request.json();
    if (!name || !email || !message) {
      return NextResponse.json({ error: 'Name, Email සහ Message එක අනිවාර්යයි.' }, { status: 400 });
    }
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('feedbacks').insert({
      name: String(name).trim(),
      email: String(email).trim(),
      rating: Math.min(5, Math.max(1, parseInt(rating || '5', 10))),
      message: String(message).trim(),
    });
    if (error) throw error;
    return NextResponse.json({ success: true, message: 'ස්තුතියි! ඔබේ Feedback එක ලැබුණා.' });
  } catch (err) {
    console.error('Feedback error:', err);
    return NextResponse.json({ error: 'Feedback එක යවන්න බැරි වුණා.' }, { status: 500 });
  }
}
