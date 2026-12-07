export const dynamic = 'force-dynamic';

export const revalidate = 0;

import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '../../../../lib/supabase';
import { adminDenied } from '../../../../lib/auth';

const TABLES = ['members', 'saved_ids', 'site_settings', 'feedbacks', 'contact_messages'];

// Reads the "role" claim out of the Supabase key without ever exposing the key
function keyRole(key) {
  if (!key) return 'missing';
  if (key.startsWith('sb_secret_')) return 'supabase secret key (new format)';
  if (key.startsWith('sb_publishable_')) return 'publishable key — WRONG (needs the secret key)';
  try {
    const payload = key.split('.')[1];
    if (!payload) return 'unknown format';
    const json = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    return json.role || 'unknown';
  } catch {
    return 'unreadable';
  }
}

// Diagnostics for the admin dashboard
export async function GET(request) {
  if (adminDenied(request, ['dashboard', 'members', 'approve', 'ids', 'messages', 'feedbacks', 'livechats', 'analysis', 'ai', 'email', 'appearance'])) return adminDenied(request, ['dashboard', 'members', 'approve', 'ids', 'messages', 'feedbacks', 'livechats', 'analysis', 'ai', 'email', 'appearance']);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
  const role = keyRole(process.env.SUPABASE_SERVICE_ROLE_KEY);

  let host = '';
  try {
    host = new URL(url).host;
  } catch {
    host = url || 'not set';
  }

  const checks = [];

  try {
    const supabase = getSupabaseAdmin();
    for (const table of TABLES) {
      const { error } = await supabase.from(table).select('*', { count: 'exact', head: true });
      checks.push({ table, ok: !error, error: error ? error.message : null });
    }
  } catch (err) {
    return NextResponse.json({
      url: host,
      role,
      fatal: err.message,
      checks: TABLES.map((t) => ({ table: t, ok: false, error: err.message })),
    });
  }

  return NextResponse.json({
    url: host,
    role,
    roleOk: role === 'service_role' || role === 'supabase secret key (new format)',
    checks,
  });
}
