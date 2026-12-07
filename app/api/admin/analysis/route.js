export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabase';
import { adminDenied } from '../../../../lib/auth';

function unauthorized() {
  return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
}

// GET — the approval queue plus everything already published
export async function GET(request) {
  if (adminDenied(request, ['analysis'])) return adminDenied(request, ['analysis']);

  try {
    const supabase = getSupabaseAdmin();

    // clear images older than their retention window
    await supabase
      .from('analysis_posts')
      .update({ image: '', image_expires_at: null })
      .neq('image', '')
      .lt('image_expires_at', new Date().toISOString());

    const { data, error } = await supabase
      .from('analysis_posts')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(120);
    if (error) throw error;

    const posts = data || [];
    const ids = posts.map((p) => p.id);

    let comments = [];
    if (ids.length) {
      const { data: rows } = await supabase
        .from('analysis_comments')
        .select('id, post_id, member_name, body, created_at')
        .in('post_id', ids)
        .order('created_at', { ascending: true });
      comments = rows || [];
    }

    return NextResponse.json({
      posts: posts.map((p) => ({ ...p, comments: comments.filter((c) => c.post_id === p.id) })),
    });
  } catch (err) {
    console.error('[admin/analysis] GET error:', err);
    return NextResponse.json({ error: 'Could not load analysis.' }, { status: 500 });
  }
}

// POST — approve, reject or delete
export async function POST(request) {
  if (adminDenied(request, ['analysis'])) return adminDenied(request, ['analysis']);

  try {
    const supabase = getSupabaseAdmin();
    const { action, id, note } = await request.json();
    if (!id) return NextResponse.json({ error: 'Missing id.' }, { status: 400 });

    if (action === 'approve') {
      const { error } = await supabase
        .from('analysis_posts')
        .update({
          status: 'approved',
          approved_at: new Date().toISOString(),
          admin_note: String(note || '').trim(),
        })
        .eq('id', id);
      if (error) throw error;
      return NextResponse.json({ success: true, message: 'Approved — now visible to members.' });
    }

    if (action === 'reject') {
      const { error } = await supabase
        .from('analysis_posts')
        .update({ status: 'rejected', admin_note: String(note || '').trim() })
        .eq('id', id);
      if (error) throw error;
      return NextResponse.json({ success: true, message: 'Rejected.' });
    }

    if (action === 'delete') {
      const { error } = await supabase.from('analysis_posts').delete().eq('id', id);
      if (error) throw error;
      return NextResponse.json({ success: true, message: 'Deleted.' });
    }

    if (action === 'clear_image') {
      const { error } = await supabase
        .from('analysis_posts')
        .update({ image: '', image_expires_at: null })
        .eq('id', id);
      if (error) throw error;
      return NextResponse.json({ success: true, message: 'Image removed.' });
    }

    return NextResponse.json({ error: 'Unknown action.' }, { status: 400 });
  } catch (err) {
    console.error('[admin/analysis] POST error:', err);
    return NextResponse.json({ error: 'Could not complete that action.' }, { status: 500 });
  }
}
