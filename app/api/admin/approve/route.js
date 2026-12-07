export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getSupabaseAdmin, PLATFORMS } from '../../../../lib/supabase';
import { getAdminSession } from '../../../../lib/auth';

function unauthorized() {
  return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
}

// GET — members waiting for approval
export async function GET(request) {
  if (!getAdminSession(request)) return unauthorized();
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('members')
    .select(
      'id, name, email, phone, city, birthday, member_type, platform, platform_id, is_enabled, approval_status, created_at'
    )
    .eq('approval_status', 'pending')
    .order('created_at', { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ pending: data });
}

// POST — save edits / approve / reject
export async function POST(request) {
  if (!getAdminSession(request)) return unauthorized();
  const { id, action, platform, platform_id } = await request.json();
  if (!id || !action) {
    return NextResponse.json({ error: 'id and action are required.' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();

  if (action === 'save') {
    if (!platform || !PLATFORMS.includes(platform)) {
      return NextResponse.json({ error: 'Please select a platform.' }, { status: 400 });
    }
    if (!platform_id || !String(platform_id).trim()) {
      return NextResponse.json({ error: 'Please enter the ID.' }, { status: 400 });
    }
    const { data, error } = await supabase
      .from('members')
      .update({ platform, platform_id: String(platform_id).trim() })
      .eq('id', id)
      .select('*')
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, member: data });
  }

  if (action === 'approve' || action === 'reject') {
    const { data, error } = await supabase
      .from('members')
      .update({ approval_status: action === 'approve' ? 'approved' : 'rejected' })
      .eq('id', id)
      .select('id, approval_status')
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true, member: data });
  }

  return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
}
