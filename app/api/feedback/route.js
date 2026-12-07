import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../lib/supabase';
import { getMemberSession } from '../../../lib/auth';

// GET — public read. Anyone can view feedback.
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

// POST — restricted to signed-in existing members.
export async function POST(request) {
  try {
    const session = getMemberSession(request);
    if (!session) {
      return NextResponse.json(
        { error: 'Please sign in to leave feedback.', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { data: member, error: memberError } = await supabase
      .from('members')
      .select('id, name, email, member_type, is_enabled')
      .eq('id', session.memberId)
      .maybeSingle();

    if (memberError || !member) {
      return NextResponse.json(
        { error: 'Please sign in again to leave feedback.', code: 'AUTH_REQUIRED' },
        { status: 401 }
      );
    }

    if (!member.is_enabled) {
      return NextResponse.json(
        { error: 'Your account is disabled. Please contact us.', code: 'DISABLED' },
        { status: 403 }
      );
    }

    if (member.member_type !== 'existing') {
      return NextResponse.json(
        {
          error: 'Feedback is open to existing members only.',
          code: 'EXISTING_ONLY',
        },
        { status: 403 }
      );
    }

    const { rating, message } = await request.json();
    if (!message || !String(message).trim()) {
      return NextResponse.json({ error: 'Please write a short message.' }, { status: 400 });
    }

    // Name and email come from the signed-in account, never from the browser.
    const { error } = await supabase.from('feedbacks').insert({
      name: member.name,
      email: member.email,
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
