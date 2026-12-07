export const dynamic = 'force-dynamic';

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabase';
import { getMemberSession } from '../../../../lib/auth';

const MAX_AVATAR = 400_000; // ~290 KB of base64 — a 256px JPEG is far smaller

function cleanAvatar(value) {
  const avatar = String(value || '').trim();
  if (!avatar) return '';
  if (!/^data:image\/(png|jpe?g|webp);base64,/i.test(avatar)) return null;
  if (avatar.length > MAX_AVATAR) return null;
  return avatar;
}

// Save the signed-in member's profile photo.
export async function POST(request) {
  const session = getMemberSession(request);
  if (!session) {
    return NextResponse.json({ error: 'Please sign in first.' }, { status: 401 });
  }

  try {
    const { avatar } = await request.json();
    const clean = cleanAvatar(avatar);
    if (clean === null) {
      return NextResponse.json(
        { error: 'That picture is not supported (use a JPG, PNG or WebP under 300 KB).' },
        { status: 400 }
      );
    }

    const supabase = getSupabaseAdmin();
    const { error } = await supabase
      .from('members')
      .update({ avatar: clean })
      .eq('id', session.memberId);

    if (error && /avatar/i.test(error.message || '')) {
      return NextResponse.json(
        { error: 'Run supabase/profiles.sql in Supabase first, then try again.' },
        { status: 400 }
      );
    }
    if (error) throw error;

    return NextResponse.json({ success: true, avatar: clean });
  } catch (err) {
    console.error('[member/avatar] error:', err.message);
    return NextResponse.json({ error: 'Could not save your picture.' }, { status: 500 });
  }
}
