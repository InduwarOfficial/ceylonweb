import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../lib/supabase';
import { getMemberSession } from '../../../lib/auth';

// GET — public read. Only feedback the admin has published is shown;
// rows from before moderation existed (status null) stay visible too.
export async function GET() {
  const supabase = getSupabaseAdmin();

  // Newest first. Ask for the extras (status + photo) and fall back step by
  // step so an older database still works.
  let rows = [];
  const attempts = [
    'id, name, email, rating, message, created_at, status, avatar',
    'id, name, email, rating, message, created_at, status',
    'id, name, email, rating, message, created_at',
  ];
  for (const cols of attempts) {
    const res = await supabase
      .from('feedbacks')
      .select(cols)
      .order('created_at', { ascending: false })
      .limit(40);
    if (!res.error) {
      rows = res.data || [];
      break;
    }
    rows = [];
  }

  const visible = rows
    .filter((f) => f.status === 'published' || f.status == null)
    .slice(0, 12);

  // The picture lives on the member account — read it live so a card shows the
  // current photo, and old feedback written before photos existed still shows one.
  const emails = [...new Set(visible.map((r) => r.email).filter(Boolean))];
  const byEmail = {};
  if (emails.length) {
    const { data: people } = await supabase
      .from('members')
      .select('email, avatar')
      .in('email', emails);
    (people || []).forEach((m) => {
      if (m.avatar) byEmail[m.email] = m.avatar;
    });
  }

  const feedbacks = visible.map(({ status, email, ...rest }) => ({
    ...rest,
    avatar: byEmail[email] || rest.avatar || '',
  }));

  return NextResponse.json({ feedbacks });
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
    const memberFields = 'id, name, email, member_type, is_enabled, avatar';
    let { data: member, error: memberError } = await supabase
      .from('members')
      .select(memberFields)
      .eq('id', session.memberId)
      .maybeSingle();

    // `avatar` column not added yet — carry on without it
    if (memberError) {
      const retry = await supabase
        .from('members')
        .select('id, name, email, member_type, is_enabled')
        .eq('id', session.memberId)
        .maybeSingle();
      member = retry.data;
      memberError = retry.error;
    }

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

    // Should new feedback wait for the admin? (default: yes)
    let review = true;
    try {
      const { data: settings } = await supabase
        .from('site_settings')
        .select('feedback_review')
        .eq('id', 1)
        .single();
      if (settings && typeof settings.feedback_review === 'boolean') review = settings.feedback_review;
    } catch {
      /* keep the safe default */
    }

    // Name and email come from the signed-in account, never from the browser.
    const row = {
      name: member.name,
      email: member.email,
      rating: Math.min(5, Math.max(1, parseInt(rating || '5', 10))),
      message: String(message).trim(),
    };
    // the member's own photo travels with the feedback, so the card shows a face
    const withAvatar = member.avatar ? { ...row, avatar: member.avatar } : row;

    let { error } = await supabase
      .from('feedbacks')
      .insert({ ...withAvatar, status: review ? 'pending' : 'published' });

    // no status column yet — save it as a plain row
    if (error) {
      // an older database may miss `avatar` or `status` — retry with the basics
      const retry = await supabase.from('feedbacks').insert(row);
      error = retry.error;
    }
    if (error) throw error;

    return NextResponse.json({
      success: true,
      pending: review,
      message: review
        ? 'Thank you — your feedback was sent to the admin and will appear once it is published.'
        : 'Thank you — your feedback is live on the site.',
    });
  } catch (err) {
    console.error('Feedback error:', err);
    return NextResponse.json({ error: 'Could not send your feedback.' }, { status: 500 });
  }
}
