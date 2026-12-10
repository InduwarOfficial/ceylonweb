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

  // ROUND 53 — the email verification state comes with the list, so the panel
  // can show who confirmed their address and who did not.
  const rich =
    'id, name, email, phone, city, birthday, member_type, platform, platform_id, is_enabled, approval_status, created_at, email_verified, email_verified_at, country, province';
  const lean =
    'id, name, email, phone, city, birthday, member_type, platform, platform_id, is_enabled, approval_status, created_at';

  let { data, error } = await supabase
    .from('members')
    .select(rich)
    .order('created_at', { ascending: false });

  // an older database without the newest columns still lists everybody
  if (error && /email_verified|country|province/i.test(error.message || '')) {
    const retry = await supabase
      .from('members')
      .select(lean)
      .order('created_at', { ascending: false });
    data = retry.data;
    error = retry.error;
  }

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  const members = (data || []).map((row) => ({
    ...row,
    // a database without the column treats the member as already confirmed,
    // which is how the site behaved before verification existed
    email_verified: row.email_verified === undefined ? true : !!row.email_verified,
  }));

  return NextResponse.json({ members });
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
