import nodemailer from 'nodemailer';
import { getSupabaseAdmin } from './supabase';

// SMTP settings DB එකෙන් (Admin Panel -> Email section) ගන්න, නැත්නම් env වලින්
async function getSmtpConfig() {
  try {
    const supabase = getSupabaseAdmin();
    const { data } = await supabase.from('site_settings').select('*').eq('id', 1).single();
    if (data && data.smtp_host) return data;
  } catch (e) {
    console.error('SMTP settings load error:', e.message);
  }
  // Env fallback
  if (process.env.SMTP_HOST) {
    return {
      smtp_host: process.env.SMTP_HOST,
      smtp_port: parseInt(process.env.SMTP_PORT || '587', 10),
      smtp_user: process.env.SMTP_USER || '',
      smtp_pass: process.env.SMTP_PASS || '',
      smtp_from: process.env.SMTP_FROM || process.env.SMTP_USER || '',
      smtp_secure: process.env.SMTP_SECURE === 'true',
      admin_email: process.env.ADMIN_NOTIFY_EMAIL || '',
    };
  }
  return null;
}

// Existing Member කෙනෙක් register වෙලා ID approve වෙන්න තියෙනවනම් Admin ට email යවන්න
export async function sendAdminNotification({ name, email, platform, platformId }) {
  const config = await getSmtpConfig();
  if (!config || !config.smtp_host || !config.admin_email) {
    console.log('[CeylonTraders] SMTP not configured - admin email skipped:', { name, email, platform, platformId });
    return { sent: false, reason: 'SMTP not configured. Admin Panel -> Email section එකෙන් SMTP settings දාන්න.' };
  }

  const transporter = nodemailer.createTransport({
    host: config.smtp_host,
    port: config.smtp_port || 587,
    secure: !!config.smtp_secure,
    auth: config.smtp_user ? { user: config.smtp_user, pass: config.smtp_pass } : undefined,
  });

  const subject = 'Waiting To Approve Id Access CeylonTraders';
  const text = `Waiting To Approve Id Access CeylonTraders

Name- ${name}
Email- ${email}
Platform- ${platform}
Id- ${platformId}

---
CeylonTraders Admin Panel එකේ Approve section එකට ගිහින් Approve කරන්න.`;

  const html = `
    <div style="font-family:Arial,sans-serif;max-width:560px;margin:0 auto;background:#0a1020;color:#e8ecf4;border-radius:16px;padding:28px;border:1px solid rgba(245,197,24,.35)">
      <h2 style="color:#f5c518;margin:0 0 6px">Waiting To Approve Id Access</h2>
      <p style="color:#94a3b8;margin:0 0 20px">CeylonTraders</p>
      <table style="width:100%;border-collapse:collapse">
        <tr><td style="padding:10px 12px;color:#94a3b8;border-bottom:1px solid rgba(255,255,255,.08)">Name</td><td style="padding:10px 12px;border-bottom:1px solid rgba(255,255,255,.08)"><b>${name}</b></td></tr>
        <tr><td style="padding:10px 12px;color:#94a3b8;border-bottom:1px solid rgba(255,255,255,.08)">Email</td><td style="padding:10px 12px;border-bottom:1px solid rgba(255,255,255,.08)"><b>${email}</b></td></tr>
        <tr><td style="padding:10px 12px;color:#94a3b8;border-bottom:1px solid rgba(255,255,255,.08)">Platform</td><td style="padding:10px 12px;border-bottom:1px solid rgba(255,255,255,.08)"><b>${platform}</b></td></tr>
        <tr><td style="padding:10px 12px;color:#94a3b8">Id</td><td style="padding:10px 12px"><b>${platformId}</b></td></tr>
      </table>
      <p style="color:#94a3b8;margin-top:20px;font-size:13px">Admin Panel එකේ <b style="color:#f5c518">Approve</b> section එකට ගිහින් මේ ID එක Approve කරන්න.</p>
    </div>`;

  await transporter.sendMail({
    from: config.smtp_from || config.smtp_user || 'CeylonTraders <no-reply@ceylontraders.com>',
    to: config.admin_email,
    subject,
    text,
    html,
  });

  return { sent: true };
}

// Admin Panel -> Email section එකෙන් Test Email යවන්න
export async function sendTestEmail(to) {
  const config = await getSmtpConfig();
  if (!config || !config.smtp_host) {
    throw new Error('SMTP settings නැහැ. මුලින් SMTP Host, Port, User, Pass දාලා Save කරන්න.');
  }
  const transporter = nodemailer.createTransport({
    host: config.smtp_host,
    port: config.smtp_port || 587,
    secure: !!config.smtp_secure,
    auth: config.smtp_user ? { user: config.smtp_user, pass: config.smtp_pass } : undefined,
  });
  await transporter.sendMail({
    from: config.smtp_from || config.smtp_user || 'CeylonTraders <no-reply@ceylontraders.com>',
    to: to || config.admin_email,
    subject: 'CeylonTraders - SMTP Test Email',
    text: 'මේක CeylonTraders SMTP Test Email එකක්. ඔයාගේ Email settings හරි විදියට වැඩ කරනවා.',
    html: '<p style="font-family:Arial">මේක <b>CeylonTraders</b> SMTP Test Email එකක්. ඔයාගේ Email settings හරි විදියට වැඩ කරනවා. ✅</p>',
  });
  return { sent: true };
}
