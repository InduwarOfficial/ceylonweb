export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabase';
import { adminDenied } from '../../../../lib/auth';

function unauthorized() {
  return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
}

// GET — every member (new + existing)
export async function GET(request) {
  if (adminDenied(request, ['members'])) return adminDenied(request, ['members']);
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('members')
    .select(
      'id, name, email, phone, city, birthday, member_type, platform, platform_id, is_enabled, approval_status, created_at'
    )
    .order('created_at', { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ members: data });
}

// PATCH — enable / disable / delete
export async function PATCH(request) {
  if (adminDenied(request, ['members'])) return adminDenied(request, ['members']);
  const { id, is_enabled, action } = await request.json();
  if (!id) return NextResponse.json({ error: 'Member id is required.' }, { status: 400 });

  const supabase = getSupabaseAdmin();

  if (action === 'delete') {
    const { error } = await supabase.from('members').delete().eq('id', id);
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    return NextResponse.json({ success: true });
  }

  const { data, error } = await supabase
    .from('members')
    .update({ is_enabled: !!is_enabled })
    .eq('id', id)
    .select('id, is_enabled')
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true, member: data });
}
