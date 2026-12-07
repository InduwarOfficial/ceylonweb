import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../lib/supabase';
import { getMemberSession } from '../../../lib/auth';

const MAX_IMAGE_BYTES = 1_600_000; // ~1.6 MB data URL

async function requireExistingMember(request, supabase) {
  const session = getMemberSession(request);
  if (!session) return { error: 'Please sign in to take part.', code: 'AUTH_REQUIRED', status: 401 };

  const { data: member } = await supabase
    .from('members')
    .select('id, name, member_type, is_enabled, avatar')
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

// Comments are read with parent_id, but a database that has not run
// supabase/analysis-comments-v2.sql yet has no such column — fall back.
async function readComments(supabase, postIds) {
  if (!postIds.length) return [];
  const withReply = await supabase
    .from('analysis_comments')
    .select('id, post_id, member_id, member_name, body, created_at, parent_id, member_avatar')
    .in('post_id', postIds)
    .order('created_at', { ascending: true })
    .limit(600);

  if (!withReply.error) return withReply.data || [];

  const plain = await supabase
    .from('analysis_comments')
    .select('id, post_id, member_id, member_name, body, created_at')
    .in('post_id', postIds)
    .order('created_at', { ascending: true })
    .limit(600);

  return (plain.data || []).map((c) => ({ ...c, parent_id: null }));
}

// Like counts + "did I like this" in one pass. Missing table = no likes yet.
async function readLikes(supabase, commentIds, memberId) {
  const counts = new Map();
  const mine = new Set();
  if (!commentIds.length) return { counts, mine };

  const { data, error } = await supabase
    .from('analysis_comment_likes')
    .select('comment_id, member_id')
    .in('comment_id', commentIds)
    .limit(3000);

  if (error) return { counts, mine };

  for (const row of data || []) {
    counts.set(row.comment_id, (counts.get(row.comment_id) || 0) + 1);
    if (memberId && row.member_id === memberId) mine.add(row.comment_id);
  }
  return { counts, mine };
}

async function decorateComments(supabase, posts, memberId) {
  const ids = posts.map((p) => p.id);
  const comments = await readComments(supabase, ids);
  const { counts, mine } = await readLikes(
    supabase,
    comments.map((c) => c.id),
    memberId
  );

  const shaped = comments.map((c) => ({
    ...c,
    like_count: counts.get(c.id) || 0,
    liked: mine.has(c.id),
    mine: !!memberId && c.member_id === memberId,
  }));

  return posts.map((p) => ({
    ...p,
    comments: shaped.filter((c) => c.post_id === p.id),
  }));
}

// GET — approved feed (public), or the signed-in member's own posts
export async function GET(request) {
  try {
    const supabase = getSupabaseAdmin();
    const { searchParams } = new URL(request.url);

    if (searchParams.get('mine') === '1') {
      const session = getMemberSession(request);
      if (!session) return NextResponse.json({ posts: [] });

      await expireImages(supabase);

      const { data } = await supabase
        .from('analysis_posts')
        .select(
          'id, member_id, member_name, member_avatar, title, platform, pair, timeframe, direction, body, image, status, admin_note, created_at, approved_at'
        )
        .eq('member_id', session.memberId)
        .order('created_at', { ascending: false })
        .limit(30);

      const mine = await decorateComments(supabase, data || [], session.memberId);
      return NextResponse.json({ posts: mine });
    }

    await expireImages(supabase);

    const { data: posts, error } = await supabase
      .from('analysis_posts')
      .select(
        'id, member_id, member_name, member_avatar, title, platform, pair, timeframe, direction, body, image, created_at, approved_at'
      )
      .eq('status', 'approved')
      .order('approved_at', { ascending: false })
      .limit(40);
    if (error) throw error;

    const session = getMemberSession(request);
    const feed = await decorateComments(supabase, posts || [], session?.memberId || null);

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

    const row = {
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
    };
    if (check.member.avatar) row.member_avatar = check.member.avatar;

    let { error } = await supabase.from('analysis_posts').insert(row);
    if (error && /member_avatar/i.test(error.message || '')) {
      delete row.member_avatar;
      const retry = await supabase.from('analysis_posts').insert(row);
      error = retry.error;
    }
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

// PATCH — two small actions on an approved analysis:
//   { action: 'comment', post_id, body, parent_id? }  → add a comment or a reply
//   { action: 'like', comment_id }                    → like / unlike a comment
export async function PATCH(request) {
  try {
    const supabase = getSupabaseAdmin();
    const check = await requireExistingMember(request, supabase);
    if (check.error) return NextResponse.json(check, { status: check.status });

    const payload = await request.json();
    const action = String(payload.action || 'comment');

    /* ---------------- like / unlike a comment ---------------- */
    if (action === 'like') {
      const commentId = String(payload.comment_id || '');
      if (!commentId) return NextResponse.json({ error: 'Missing comment.' }, { status: 400 });

      const { data: comment } = await supabase
        .from('analysis_comments')
        .select('id')
        .eq('id', commentId)
        .maybeSingle();
      if (!comment) return NextResponse.json({ error: 'That comment is gone.' }, { status: 404 });

      const { data: existing, error: readErr } = await supabase
        .from('analysis_comment_likes')
        .select('comment_id')
        .eq('comment_id', commentId)
        .eq('member_id', check.member.id)
        .maybeSingle();

      if (readErr) {
        return NextResponse.json(
          { error: 'Likes are not set up yet — run supabase/analysis-comments-v2.sql.' },
          { status: 503 }
        );
      }

      if (existing) {
        await supabase
          .from('analysis_comment_likes')
          .delete()
          .eq('comment_id', commentId)
          .eq('member_id', check.member.id);
      } else {
        const { error: insertErr } = await supabase
          .from('analysis_comment_likes')
          .insert({ comment_id: commentId, member_id: check.member.id });
        if (insertErr) throw insertErr;
      }

      const { count } = await supabase
        .from('analysis_comment_likes')
        .select('comment_id', { count: 'exact', head: true })
        .eq('comment_id', commentId);

      return NextResponse.json({ success: true, liked: !existing, like_count: count || 0 });
    }

    /* ---------------- add a comment or a reply ---------------- */
    const { post_id, parent_id } = payload;
    const text = String(payload.body || '').trim();
    if (!post_id) return NextResponse.json({ error: 'Missing analysis.' }, { status: 400 });
    if (!text) return NextResponse.json({ error: 'Write something first.' }, { status: 400 });
    if (text.length > 1000)
      return NextResponse.json({ error: 'That comment is too long.' }, { status: 400 });

    const { data: post } = await supabase
      .from('analysis_posts')
      .select('id, status, member_id')
      .eq('id', post_id)
      .maybeSingle();

    const own = post && post.member_id === check.member.id;
    if (!post || (post.status !== 'approved' && !own)) {
      return NextResponse.json({ error: 'This analysis is not published yet.' }, { status: 403 });
    }

    // Only one level of replies: a reply to a reply joins the same thread.
    let parentId = null;
    if (parent_id) {
      const { data: parent } = await supabase
        .from('analysis_comments')
        .select('id, post_id, parent_id')
        .eq('id', parent_id)
        .maybeSingle();
      if (parent && parent.post_id === post_id) parentId = parent.parent_id || parent.id;
    }

    const row = {
      post_id,
      member_id: check.member.id,
      member_name: check.member.name,
      body: text,
    };
    if (check.member.avatar) row.member_avatar = check.member.avatar;

    let { error } = await supabase.from('analysis_comments').insert({ ...row, parent_id: parentId });
    if (error && /member_avatar/i.test(error.message || '')) {
      delete row.member_avatar;
    }
    if (error && /parent_id|member_avatar/i.test(error.message || '')) {
      // replies need supabase/analysis-comments-v2.sql — save it as a normal
      // comment instead of losing what the member wrote
      const retry = await supabase.from('analysis_comments').insert(row);
      error = retry.error;
    }
    if (error) throw error;

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error('[analysis] PATCH error:', err);
    return NextResponse.json({ error: 'Could not save that.' }, { status: 500 });
  }
}
