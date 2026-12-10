/*
  ROUND 53 — one trading account, one member.

  A platform ID is compared the way a human reads it: case does not matter and
  stray spaces do not matter. "Exness 12345678" and "12345678 " are the same
  account, and so are "ab-123" and "AB-123".

  The database keeps a stored copy of this key (members.platform_id_key) with a
  unique index over it, so two people cannot slip in at the same moment.
*/

export function normalizeId(value) {
  return String(value || '')
    .replace(/\s+/g, '')
    .trim()
    .toUpperCase();
}

export function sameId(a, b) {
  const left = normalizeId(a);
  return left !== '' && left === normalizeId(b);
}

/*
  Is this ID already spoken for?

  approved -> taken (the account already belongs to a member)
  pending  -> taken (two people cannot share one account)
  rejected -> free, so a member can fix a mistake and register again

  Needs a supabase client, so the register route and the live check in the form
  both ask the same question and get the same answer.
*/
export async function findTakenId(supabase, rawId) {
  const key = normalizeId(rawId);
  if (!key || key.length < 4) return { taken: false, checked: false };

  let rows = null;
  const keyed = await supabase
    .from('members')
    .select('id, platform, platform_id, approval_status')
    .eq('platform_id_key', key)
    .limit(10);

  if (!keyed.error) {
    rows = keyed.data || [];
  } else {
    // an older database without the stored key: match, then compare by hand
    const loose = await supabase
      .from('members')
      .select('id, platform, platform_id, approval_status')
      .ilike('platform_id', rawId)
      .limit(20);
    if (loose.error) return { taken: false, checked: false };
    rows = (loose.data || []).filter((row) => normalizeId(row.platform_id) === key);
  }

  const live = rows.filter((row) => (row.approval_status || 'approved') !== 'rejected');
  if (!live.length) return { taken: false, checked: true };

  const approved = live.find((row) => (row.approval_status || 'approved') === 'approved');
  if (approved) {
    return {
      taken: true,
      checked: true,
      reason: 'approved',
      code: 'ID_TAKEN',
      message:
        'This trading account ID is already registered and approved. Sign in with that account instead, or contact us if it is not yours.',
    };
  }
  return {
    taken: true,
    checked: true,
    reason: 'pending',
    code: 'ID_WAITING',
    message:
      'This trading account ID is already waiting for approval. Sign in with that account, or contact us if you think it is a mistake.',
  };
}
