export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getSupabaseAdmin, PLATFORMS } from '../../../../lib/supabase';
import { adminDenied } from '../../../../lib/auth';

function unauthorized() {
  return NextResponse.json({ error: 'Admin login required.' }, { status: 401 });
}

// GET — members waiting for approval
export async function GET(request) {
  if (adminDenied(request, ['approve'])) return adminDenied(request, ['approve']);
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
  if (adminDenied(request, ['approve'])) return adminDenied(request, ['approve']);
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
    // Approving also accepts the member's platform ID — read it first so the
    // approved ID can be filed under Saved IDs in the same breath.
    let row = null;
    if (action === 'approve') {
      const read = await supabase
        .from('members')
        .select('id, platform, platform_id')
        .eq('id', id)
        .maybeSingle();
      row = read.data || null;
    }

    // the panel may send the edited platform/ID straight with the approval
    const patch = { approval_status: action === 'approve' ? 'approved' : 'rejected' };
    if (action === 'approve') {
      const p = platform && PLATFORMS.includes(platform) ? platform : null;
      const pid = platform_id && String(platform_id).trim();
      if (p && pid) {
        patch.platform = p;
        patch.platform_id = pid;
        row = { ...(row || {}), platform: p, platform_id: pid };
      }
    }

    const { data, error } = await supabase
      .from('members')
      .update(patch)
      .eq('id', id)
      .select('id, approval_status')
      .single();
    if (error) return NextResponse.json({ error: error.message }, { status: 500 });

    let savedId = null;
    let savedWarning = '';

    if (action === 'approve') {
      const platform = row?.platform;
      const platformId = row?.platform_id ? String(row.platform_id).trim() : '';

      if (!platform || !platformId) {
        savedWarning =
          'Approved, but this member has no platform ID on file — nothing was added to Saved IDs.';
      } else if (!PLATFORMS.includes(platform)) {
        savedWarning = `Approved, but "${platform}" is not a supported platform — the ID was not filed.`;
      } else {
        // add the approved ID to Saved IDs (a duplicate is fine — it is simply
        // already verified, which is exactly what we want)
        const existing = await supabase
          .from('saved_ids')
          .select('id')
          .eq('platform', platform)
          .eq('platform_id', platformId)
          .maybeSingle();

        if (existing.data) {
          savedId = { platform, platform_id: platformId, already: true };
        } else {
          const insert = await supabase
            .from('saved_ids')
            .insert({ platform, platform_id: platformId })
            .select('id, platform, platform_id')
            .single();

          if (insert.error) {
            savedWarning = `Approved, but the ID could not be added to Saved IDs: ${insert.error.message}`;
          } else {
            savedId = { ...insert.data, already: false };
          }
        }
      }
    }

    return NextResponse.json({
      success: true,
      member: data,
      savedId,
      warning: savedWarning || undefined,
    });
  }

  return NextResponse.json({ error: 'Invalid action.' }, { status: 400 });
}
