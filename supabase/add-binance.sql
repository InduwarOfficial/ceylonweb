-- ============================================================
-- Add Binance to the allowed platforms
-- Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================

alter table public.members drop constraint if exists members_platform_check;
alter table public.members
  add constraint members_platform_check
  check (platform in ('Exness', 'Neex', 'Mexc', 'Weex', 'Binance'));

alter table public.saved_ids drop constraint if exists saved_ids_platform_check;
alter table public.saved_ids
  add constraint saved_ids_platform_check
  check (platform in ('Exness', 'Neex', 'Mexc', 'Weex', 'Binance'));

-- Verify
select conname, pg_get_constraintdef(oid) as definition
from pg_constraint
where conrelid in ('public.members'::regclass, 'public.saved_ids'::regclass)
  and contype = 'c';
