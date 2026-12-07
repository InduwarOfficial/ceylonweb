export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getSupabaseAdmin, PLATFORMS } from '../../../../lib/supabase';
import { adminDenied } from '../../../../lib/auth';

function unauthorized() {
  return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
}

// GET — all saved IDs
export async function GET(request) {
  if (adminDenied(request, ['ids', 'approve'])) return adminDenied(request, ['ids', 'approve']);
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('saved_ids')
    .select('*')
    .order('created_at', { ascending: false });
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ ids: data });
}

// POST — add a verified ID manually
export async function POST(request) {
  if (adminDenied(request, ['ids', 'approve'])) return adminDenied(request, ['ids', 'approve']);
  const { platform, platform_id } = await request.json();
  if (!platform || !PLATFORMS.includes(platform)) {
    return NextResponse.json({ error: 'Please select a platform.' }, { status: 400 });
  }
  if (!platform_id || !String(platform_id).trim()) {
    return NextResponse.json({ error: 'Please enter the ID / UID.' }, { status: 400 });
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('saved_ids')
    .insert({ platform, platform_id: String(platform_id).trim() })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') {
      return NextResponse.json({ error: 'This ID is already saved.' }, { status: 400 });
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  // Auto-approve any pending member that matches this ID
  const { data: autoApproved } = await supabase
    .from('members')
    .update({ approval_status: 'approved' })
    .eq('platform', platform)
    .eq('platform_id', String(platform_id).trim())
    .eq('approval_status', 'pending')
    .select('id');

  return NextResponse.json({
    success: true,
    savedId: data,
    autoApprovedCount: autoApproved?.length || 0,
  });
}

// PATCH — change the platform only (the ID itself is locked)
export async function PATCH(request) {
  if (adminDenied(request, ['ids', 'approve'])) return adminDenied(request, ['ids', 'approve']);
  const { id, platform } = await request.json();
  if (!id || !platform || !PLATFORMS.includes(platform)) {
    return NextResponse.json({ error: 'Please select a platform.' }, { status: 400 });
  }
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('saved_ids')
    .update({ platform }) // platform_id is intentionally never updated
    .eq('id', id)
    .select('*')
    .single();
  if (error) {
    if (error.code === '23505') {
      return NextResponse.json(
        { error: 'That platform already has this ID saved.' },
        { status: 400 }
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
  return NextResponse.json({ success: true, savedId: data });
}

// DELETE — remove a saved ID
export async function DELETE(request) {
  if (adminDenied(request, ['ids', 'approve'])) return adminDenied(request, ['ids', 'approve']);
  const { id } = await request.json();
  if (!id) return NextResponse.json({ error: 'ID is required.' }, { status: 400 });
  const supabase = getSupabaseAdmin();
  const { error } = await supabase.from('saved_ids').delete().eq('id', id);
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ success: true });
}
