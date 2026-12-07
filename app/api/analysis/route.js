import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../lib/supabase';
import { getMemberSession } from '../../../lib/auth';

const MAX_IMAGE_BYTES = 1_600_000; // ~1.6 MB data URL

async function requireExistingMember(request, supabase) {
  const session = getMemberSession(request);
  if (!session) return { error: 'Please sign in to take part.', code: 'AUTH_REQUIRED', status: 401 };

  const { data: member } = await supabase
    .from('members')
    .select('id, name, member_type, is_enabled')
    .eq('id', session.memberId)
    .maybeSingle();

  if (!member) return { error: 'Please sign in again.', code: 'AUTH_REQUIRED', status: 401 };
  if (!member.is_enabled)
    return { error: 'Your account is disabled. Please contact us.', code: 'DISABLED', status: 403 };
  if (member.member_type !== 'existing')
    return {
      error: 'Only existing members can share and discuss analysis.',
      code: 'EXISTING_ONLY',
      status: 403,
    };

  return { member };
}

async function expireImages(supabase) {
  try {
    await supabase
      .from('analysis_posts')
      .update({ image: '', image_expires_at: null })
      .neq('image', '')
      .lt('image_expires_at', new Date().toISOString());
  } catch (err) {
    console.error('[analysis] image expiry failed:', err.message);
  }
}

// GET — approved feed (public), or the signed-in member's own posts
export async function GET(request) {
  try {
    const supabase = getSupabaseAdmin();
    const { searchParams } = new URL(request.url);

    if (searchParams.get('mine') === '1') {
      const session = getMemberSession(request);
      if (!session) return NextResponse.json({ posts: [] });
      const { data } = await supabase
        .from('analysis_posts')
        .select('id, title, status, created_at, admin_note, pair, direction')
        .eq('member_id', session.memberId)
        .order('created_at', { ascending: false })
        .limit(20);
      return NextResponse.json({ posts: data || [] });
    }

    await expireImages(supabase);

    const { data: posts, error } = await supabase
      .from('analysis_posts')
      .select(
        'id, member_name, title, platform, pair, timeframe, direction, body, image, created_at, approved_at'
      )
      .eq('status', 'approved')
      .order('approved_at', { ascending: false })
      .limit(40);
    if (error) throw error;

    const ids = (posts || []).map((p) => p.id);
    let comments = [];
    if (ids.length) {
      const { data } = await supabase
        .from('analysis_comments')
        .select('id, post_id, member_name, body, created_at')
        .in('post_id', ids)
        .order('created_at', { ascending: true })
        .limit(400);
      comments = data || [];
    }

    const feed = (posts || []).map((p) => ({
      ...p,
      comments: comments.filter((c) => c.post_id === p.id),
    }));

    return NextResponse.json({ posts: feed });
  } catch (err) {
    console.error('[analysis] GET error:', err);
    return NextResponse.json({ posts: [] });
  }
}

// POST — publish a new analysis
export async function POST(request) {
  try {
    const supabase = getSupabaseAdmin();
    const check = await requireExistingMember(request, supabase);
    if (check.error) return NextResponse.json(check, { status: check.status });

    // select('*') so a database that has not run the newest SQL yet still works
    const { data: settings } = await supabase
      .from('site_settings')
      .select('*')
      .eq('id', 1)
      .single();

    if (settings && settings.analysis_enabled === false) {
      return NextResponse.json(
        { error: 'Analysis sharing is paused by the admin right now.' },
        { status: 403 }
      );
    }

    const { title, platform, pair, timeframe, direction, body, image } = await request.json();

    const cleanTitle = String(title || '').trim();
    const cleanBody = String(body || '').trim();
    if (cleanTitle.length < 4)
      return NextResponse.json({ error: 'Give your analysis a clear title.' }, { status: 400 });
    if (cleanBody.length < 15)
      return NextResponse.json(
        { error: 'Please write a little more — at least a couple of sentences.' },
        { status: 400 }
      );

    let cleanImage = '';
    if (image) {
      if (!/^data:image\/(png|jpe?g|webp);base64,/i.test(String(image))) {
        return NextResponse.json({ error: 'That image format is not supported.' }, { status: 400 });
      }
      if (String(image).length > MAX_IMAGE_BYTES) {
        return NextResponse.json(
          { error: 'That chart image is too large. Please use a smaller screenshot.' },
          { status: 400 }
        );
      }
      cleanImage = String(image);
    }

    const days = Math.min(30, Math.max(1, parseInt(settings?.analysis_image_days || '7', 10)));
    const expires = new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
    // New analyses are shared with every other existing member immediately.
    // The admin can turn on "review first" (analysis_review) to hold them back;
    // without that column the default is the open, auto-shared behaviour.
    const review =
      settings && Object.prototype.hasOwnProperty.call(settings, 'analysis_review')
        ? settings.analysis_review === true
        : false;
    const autoApprove = !review;

    const { error } = await supabase.from('analysis_posts').insert({
      member_id: check.member.id,
      member_name: check.member.name,
      title: cleanTitle,
      platform: String(platform || '').trim(),
      pair: String(pair || '').trim().toUpperCase(),
      timeframe: String(timeframe || '').trim().toUpperCase(),
      direction: ['buy', 'sell', 'neutral'].includes(direction) ? direction : 'neutral',
      body: cleanBody,
      image: cleanImage,
      image_expires_at: cleanImage ? expires : null,
      status: autoApprove ? 'approved' : 'pending',
      approved_at: autoApprove ? new Date().toISOString() : null,
    });
    if (error) throw error;

    return NextResponse.json({
      success: true,
      approved: autoApprove,
      message: autoApprove
        ? 'Published — every existing member can see it now.'
        : 'Submitted — an admin will review it and it will appear here once approved.',
    });
  } catch (err) {
    console.error('[analysis] POST error:', err);
    return NextResponse.json({ error: 'Could not publish your analysis.' }, { status: 500 });
  }
}

// PATCH — add a comment to an approved analysis
export async function PATCH(request) {
  try {
    const supabase = getSupabaseAdmin();
    const check = await requireExistingMember(request, supabase);
    if (check.error) return NextResponse.json(check, { status: check.status });

    const { post_id, body } = await request.json();
    const text = String(body || '').trim();
    if (!post_id) return NextResponse.json({ error: 'Missing analysis.' }, { status: 400 });
    if (!text) return NextResponse.json({ error: 'Write something first.' }, { status: 400 });
    if (text.length > 1000)
      return NextResponse.json({ error: 'That comment is too long.' }, { status: 400 });

    const { data: post } = await supabase
      .from('analysis_posts')
      .select('id, status')
      .eq('id', post_id)
      .maybeSingle();

    if (!post || post.status !== 'approved') {
      return NextResponse.json(
        { error: 'This analysis is not published yet.' },
        { status: 403 }
      );
    }

    const { error } = await supabase.from('analysis_comments').insert({
      post_id,
      member_id: check.member.id,
      member_name: check.member.name,
      body: text,
    });
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[analysis] PATCH error:', err);
    return NextResponse.json({ error: 'Could not add your comment.' }, { status: 500 });
  }
}
