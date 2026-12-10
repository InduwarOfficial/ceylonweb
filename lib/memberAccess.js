/*
  ROUND 60 — the reading room is for confirmed emails.

  A member may sign in and look at the dashboard, but the lesson library and the
  PDF library only open once the 6 digit code has been typed. This helper is the
  single place that decides that, so every API that hands out a lesson or a file
  asks the same question and gives the same answer.

  Two safety rules:
    • an older database without the email_verified column stays open — locking
      every member out of a site that cannot verify anybody would be worse
    • if the admin switched verification off in Settings, nobody is locked out
*/

const LOCKED_MESSAGE =
  'Confirm your email address first — then the lessons and PDF library open for you.';

async function readSettings(supabase) {
  try {
    const { data } = await supabase.from('site_settings').select('*').eq('id', 1).maybeSingle();
    return data || {};
  } catch {
    return {};
  }
}

// who is asking, and may they read?
// returns { ok, verified, enabled, locked, email, member, message }
export async function checkEmailAccess(supabase, memberId) {
  if (!memberId) {
    return { ok: false, verified: false, enabled: true, locked: false, email: '', member: null };
  }

  let { data, error } = await supabase
    .from('members')
    .select('id, name, email, member_type, email_verified')
    .eq('id', memberId)
    .maybeSingle();

  let missingColumn = false;

  // a database that has not run INSTALL-ALL.sql yet
  if (error && /email_verified/i.test(error.message || '')) {
    missingColumn = true;
    const retry = await supabase
      .from('members')
      .select('id, name, email, member_type')
      .eq('id', memberId)
      .maybeSingle();
    data = retry.data || null;
    error = retry.error;
  }

  if (error || !data) {
    // never take the library away because the database hiccuped
    return { ok: false, verified: true, enabled: true, locked: false, email: '', member: null };
  }

  const config = await readSettings(supabase);
  const enabled = config.verify_enabled !== false;
  const verified = missingColumn ? true : !!data.email_verified;
  const locked = enabled && !verified && !missingColumn;

  return {
    ok: true,
    verified,
    enabled,
    locked,
    email: data.email || '',
    member: data,
    message: locked ? LOCKED_MESSAGE : '',
  };
}

export { LOCKED_MESSAGE };
