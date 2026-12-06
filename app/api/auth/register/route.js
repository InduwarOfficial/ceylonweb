import { NextResponse } from 'next/server';
import { getSupabaseAdmin, PLATFORMS } from '../../../../lib/supabase';
import { hashPassword } from '../../../../lib/auth';
import { sendAdminNotification } from '../../../../lib/mailer';

export async function POST(request) {
  try {
    const body = await request.json();
    const { memberType, name, email, phone, city, birthday, password, confirmPassword, platform, platformId } = body;

    // Validation
    if (!name || !email || !phone || !city || !birthday || !password || !confirmPassword) {
      return NextResponse.json({ error: 'අනිවාර්යයෙන්ම හැම field එකම පුරවන්න.' }, { status: 400 });
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return NextResponse.json({ error: 'හරි Email එකක් දාන්න.' }, { status: 400 });
    }
    if (password.length < 6) {
      return NextResponse.json({ error: 'Password එක අක්ෂර 6කට වඩා තියෙන්න ඕන.' }, { status: 400 });
    }
    if (password !== confirmPassword) {
      return NextResponse.json({ error: 'Password දෙක ගැලපෙන්නෙ නැහැ. නැවත ටයිප් කරන්න.' }, { status: 400 });
    }
    if (!['new', 'existing'].includes(memberType)) {
      return NextResponse.json({ error: 'Member type එක තෝරන්න (New / Existing).' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    // Email එක දැනටමත් තියෙනවද?
    const { data: existing } = await supabase.from('members').select('id').eq('email', email.toLowerCase().trim()).maybeSingle();
    if (existing) {
      return NextResponse.json({ error: 'මේ Email එකෙන් දැනටමත් Register වෙලා තියෙනවා. Sign In කරන්න.' }, { status: 400 });
    }

    let approvalStatus = 'approved';
    let finalPlatform = null;
    let finalPlatformId = null;

    if (memberType === 'existing') {
      if (!platform || !PLATFORMS.includes(platform)) {
        return NextResponse.json({ error: 'Platform එකක් තෝරන්න (Exness / Neex / Mexc / Weex).' }, { status: 400 });
      }
      if (!platformId || !String(platformId).trim()) {
        return NextResponse.json({ error: `${platform} ID එක දාන්න.` }, { status: 400 });
      }
      finalPlatform = platform;
      finalPlatformId = String(platformId).trim();

      // Admin Panel -> ID section එකේ මේ ID එක saved වෙලා තියෙනවද?
      const { data: saved } = await supabase
        .from('saved_ids')
        .select('id')
        .eq('platform', finalPlatform)
        .eq('platform_id', finalPlatformId)
        .maybeSingle();

      approvalStatus = saved ? 'approved' : 'pending';
    }

    const passwordHash = await hashPassword(password);

    const { data: member, error } = await supabase
      .from('members')
      .insert({
        name: String(name).trim(),
        email: email.toLowerCase().trim(),
        phone: String(phone).trim(),
        city: String(city).trim(),
        birthday,
        password_hash: passwordHash,
        member_type: memberType,
        platform: finalPlatform,
        platform_id: finalPlatformId,
        approval_status: approvalStatus,
        is_enabled: true,
      })
      .select('id, name, email, member_type, platform, platform_id, approval_status')
      .single();

    if (error) {
      console.error('Register error:', error);
      return NextResponse.json({ error: 'Register වෙන්න බැරි වුණා. නැවත උත්සාහ කරන්න.' }, { status: 500 });
    }

    // ID approve වෙන්න තියෙනවනම් Admin ට Email යවන්න
    if (approvalStatus === 'pending') {
      try {
        await sendAdminNotification({
          name: member.name,
          email: member.email,
          platform: finalPlatform,
          platformId: finalPlatformId,
        });
      } catch (mailErr) {
        console.error('Admin notification email failed:', mailErr.message);
        // Registration එක fail කරන්න එපා - Admin Panel -> Approve එකේ පෙන්නනවා
      }
    }

    return NextResponse.json({
      success: true,
      approvalStatus,
      message:
        approvalStatus === 'pending'
          ? `Register වුණා! නමුත් ඔබේ ${finalPlatform} ID එක Admin විසින් Approve කරන්න ඕන. Sign In කරද්දි Waiting Message එක පෙන්නනවා.`
          : 'Register වුණා! දැන් Sign In කරන්න පුළුවන්.',
      member,
    });
  } catch (err) {
    console.error('Register exception:', err);
    return NextResponse.json({ error: 'Server error එකක් වුණා. නැවත උත්සාහ කරන්න.' }, { status: 500 });
  }
}
