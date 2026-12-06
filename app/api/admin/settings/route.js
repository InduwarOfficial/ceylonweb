import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabase';
import { getAdminSession } from '../../../../lib/auth';
import { sendTestEmail } from '../../../../lib/mailer';

function unauthorized() {
  return NextResponse.json({ error: 'Admin login required' }, { status: 401 });
}

// GET - Email / SMTP Settings (password එක පෙන්නන්නේ නැහැ)
export async function GET(request) {
  if (!getAdminSession(request)) return unauthorized();
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase.from('site_settings').select('*').eq('id', 1).single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({
    settings: {
      admin_email: data.admin_email || '',
      smtp_host: data.smtp_host || '',
      smtp_port: data.smtp_port || 587,
      smtp_user: data.smtp_user || '',
      smtp_from: data.smtp_from || '',
      smtp_secure: !!data.smtp_secure,
      has_pass: !!data.smtp_pass,
    },
  });
}

// POST - Settings Save කරන්න / Test Email යවන්න
export async function POST(request) {
  if (!getAdminSession(request)) return unauthorized();
  const body = await request.json();
  const supabase = getSupabaseAdmin();

  if (body.action === 'test') {
    try {
      await sendTestEmail(body.to || undefined);
      return NextResponse.json({ success: true, message: 'Test Email එක යවපුණා! Inbox එක බලන්න.' });
    } catch (err) {
      return NextResponse.json({ error: err.message }, { status: 500 });
    }
  }

  const { admin_email, smtp_host, smtp_port, smtp_user, smtp_pass, smtp_from, smtp_secure } = body;

  // Password එක හිස්ව එවුවොත් පරණ එක තියාගන්න
  let updateData = {
    admin_email: admin_email || '',
    smtp_host: smtp_host || '',
    smtp_port: parseInt(smtp_port || '587', 10),
    smtp_user: smtp_user || '',
    smtp_from: smtp_from || '',
    smtp_secure: !!smtp_secure,
    updated_at: new Date().toISOString(),
  };
  if (smtp_pass && String(smtp_pass).trim()) {
    updateData.smtp_pass = String(smtp_pass).trim();
  }

  const { data, error } = await supabase
    .from('site_settings')
    .update(updateData)
    .eq('id', 1)
    .select('*')
    .single();
  if (error) return NextResponse.json({ error: error.message }, { status: 500 });

  return NextResponse.json({
    success: true,
    settings: {
      admin_email: data.admin_email || '',
      smtp_host: data.smtp_host || '',
      smtp_port: data.smtp_port || 587,
      smtp_user: data.smtp_user || '',
      smtp_from: data.smtp_from || '',
      smtp_secure: !!data.smtp_secure,
      has_pass: !!data.smtp_pass,
    },
  });
}
