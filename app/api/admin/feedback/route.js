export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabase';
import { getAdminSession } from '../../../../lib/auth';

// Admin feedback desk: read everything, edit, publish, unpublish, delete.

async function guard(request) {
  if (!getAdminSession(request)) {
    return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
  }
  return null;
}

export async function GET(request) {
  const denied = await guard(request);
  if (denied) return denied;

  const supabase = getSupabaseAdmin();

  const withStatus = await supabase
    .from('feedbacks')
    .select('id, name, email, rating, message, created_at, status, approved_at, avatar')
    .order('created_at', { ascending: false })
    .limit(200);

  if (!withStatus.error) {
    const rows = (withStatus.data || []).map((f) => ({
      ...f,
      status: f.status || 'published',
    }));

    // fill in the member's current photo where the row has none
    const emails = [...new Set(rows.map((r) => r.email).filter(Boolean))];
    if (emails.length) {
      const { data: people } = await supabase
        .from('members')
        .select('email, avatar')
        .in('email', emails);
      const byEmail = {};
      (people || []).forEach((m) => {
        if (m.avatar) byEmail[m.email] = m.avatar;
      });
      rows.forEach((r) => {
        if (!r.avatar && byEmail[r.email]) r.avatar = byEmail[r.email];
      });
    }

    return NextResponse.json({ feedbacks: rows });
  }

  // older database without the status column — everything counts as published
  const plain = await supabase
    .from('feedbacks')
    .select('id, name, email, rating, message, created_at')
    .order('created_at', { ascending: false })
    .limit(200);
  if (plain.error) {
    return NextResponse.json({ error: plain.error.message }, { status: 500 });
  }
  return NextResponse.json({
    feedbacks: (plain.data || []).map((f) => ({ ...f, status: 'published' })),
    needsSql: true,
  });
}

export async function POST(request) {
  const denied = await guard(request);
  if (denied) return denied;

  try {
    const body = await request.json();
    const supabase = getSupabaseAdmin();
    const action = String(body.action || '');
    const id = String(body.id || '');

    if (!id) return NextResponse.json({ error: 'Missing feedback id.' }, { status: 400 });

    if (action === 'delete') {
      const { error } = await supabase.from('feedbacks').delete().eq('id', id);
      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    if (action === 'publish' || action === 'unpublish' || action === 'reject') {
      const status = action === 'publish' ? 'published' : action === 'reject' ? 'rejected' : 'pending';
      const { error } = await supabase
        .from('feedbacks')
        .update({
          status,
          approved_at: status === 'published' ? new Date().toISOString() : null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', id);
      if (error && /status|approved_at|updated_at/i.test(error.message || '')) {
        return NextResponse.json(
          { error: 'Run supabase/feedback-moderation.sql first, then try again.' },
          { status: 400 }
        );
      }
      if (error) throw error;
      return NextResponse.json({ success: true, status });
    }

    if (action === 'update') {
      const patch = { updated_at: new Date().toISOString() };
      if (body.name !== undefined) patch.name = String(body.name || '').trim().slice(0, 80);
      if (body.message !== undefined) {
        const message = String(body.message || '').trim();
        if (message.length < 4)
          return NextResponse.json({ error: 'The feedback text is too short.' }, { status: 400 });
        patch.message = message.slice(0, 1200);
      }
      if (body.rating !== undefined)
        patch.rating = Math.min(5, Math.max(1, parseInt(body.rating, 10) || 5));
      if (body.publish) {
        patch.status = 'published';
        patch.approved_at = new Date().toISOString();
      }

      let { error } = await supabase.from('feedbacks').update(patch).eq('id', id);
      if (error && /status|approved_at|updated_at/i.test(error.message || '')) {
        // save the text at least
        const { status, approved_at, updated_at, ...rest } = patch;
        const retry = await supabase.from('feedbacks').update(rest).eq('id', id);
        error = retry.error;
      }
      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (err) {
    console.error('[admin/feedback] error:', err.message);
    return NextResponse.json({ error: 'Could not complete that.' }, { status: 500 });
  }
}
