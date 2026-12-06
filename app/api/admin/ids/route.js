import { NextResponse } from 'next/server';
import { getSupabaseAdmin, PLATFORMS } from '../../../../lib/supabase';
import { getAdminSession } from '../../../../lib/auth';

function unauthorized() {
  return NextResponse.json({ error: 'Admin login required' }, { status: 401 });
}

// GET - Saved IDs ඔක්කොම
export async function GET(request) {
  if (!getAdminSession(request)) return unauthorized();
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('saved_ids')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ids: data });
}

// POST - අලුත් ID එකක් Manual add කරන්න
export async function POST(request) {
  if (!getAdminSession(request)) return unauthorized();
  const { platform, platform_id } = await request.json();
  if (!platform || !PLATFORMS.includes(platform)) {
    return NextResponse.json({ error: 'Platform එකක් තෝරන්න.' }, { status: 400 });
  }
  if (!platform_id || !String(platform_id).trim()) {
    return NextResponse.json({ error: 'ID / UID එක දාන්න.' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('saved_ids')
    .insert({ platform, platform_id: String(platform_id).trim() })
    .select('*')
    .single();
  if (error) {
    if (error.code === '23505') return NextResponse.json({ error: 'මේ ID එක දැනටමත් Saved වෙලා තියෙනවා.' }, { status: 400 });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // මේ ID එකට ගැලපෙන Pending Members ලා ඉන්නවනම් Auto Approve කරන්න
  const { data: autoApproved } = await supabase
    .from('members')
    .update({ approval_status: 'approved' })
    .eq('platform', platform)
    .eq('platform_id', String(platform_id).trim())
    .eq('approval_status', 'pending')
    .select('id');

  return NextResponse.json({ success: true, savedId: data, autoApprovedCount: autoApproved?.length || 0 });
}

// PATCH - Platform එක විතරක් Change කරන්න (ID එක Edit කරන්න බැහැ)
export async function PATCH(request) {
  if (!getAdminSession(request)) return unauthorized();
  const { id, platform } = await request.json();
  if (!id || !platform || !PLATFORMS.includes(platform)) {
    return NextResponse.json({ error: 'Platform එකක් තෝරන්න.' }, { status: 400 });
  }
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('saved_ids')
    .update({ platform }) // platform_id update කරන්නේ නැහැ - ID එක Edit කරන්න බැහැ
    .eq('id', id)
    .select('*')
    .single();
  if (error) {
    if (error.code === '23505') return NextResponse.json({ error: 'මේ Platform + ID එක දැනටමත් තියෙනවා.' }, { status: 400 });
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, savedId: data });
}

// DELETE - Saved ID එක Delete කරන්න
export async function DELETE(request) {
  if (!getAdminSession(request)) return unauthorized();
  const { id } = await request.json();
  if (!id) return NextResponse.json({ error: 'ID එක ඕන.' }, { status: 400 });
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from('saved_ids').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
