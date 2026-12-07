import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabase';
import { getMemberSession } from '../../../../lib/auth';

export async function GET(request) {
  const session = getMemberSession(request);
  if (!session) {
    return NextResponse.json({ error: 'Not logged in' }, { status: 401 });
  }
  const supabase = getSupabaseAdmin();
  const { data: member } = await supabase
    .from('members')
    .select('id, name, email, phone, city, birthday, member_type, platform, platform_id, approval_status, is_enabled, created_at, avatar')
    .eq('id', session.memberId)
    .maybeSingle();

  if (!member) {
    return NextResponse.json({ error: 'Member not found' }, { status: 404 });
  }
  return NextResponse.json({ member });
}
