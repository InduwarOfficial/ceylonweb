export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabase';
import { findTakenId } from '../../../../lib/ids';

/*
  ROUND 53 — "is this trading account already taken?"

  The register form asks this as soon as the ID is typed, so a member learns it
  before they fill in the whole form. Only a yes/no leaves this route: nothing
  about the other member is ever returned.
*/

export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const raw = String(body.platformId || '').trim();
    const supabase = getSupabaseAdmin();
    const found = await findTakenId(supabase, raw);

    if (!found.taken) {
      return NextResponse.json({ available: true, checked: !!found.checked });
    }
    // only a yes/no leaves here: nothing about the other member is returned
    return NextResponse.json({
      available: false,
      checked: true,
      reason: found.reason,
      message: found.message,
    });
  } catch (err) {
    return NextResponse.json({ available: true, checked: false, error: err.message });
  }
}
