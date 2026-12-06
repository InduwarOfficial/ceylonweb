-- ============================================================
-- CeylonTraders — Permissions Fix
--
-- Run this if you see errors like:
--   "permission denied for table saved_ids"
--   "permission denied for table members"
--
-- Supabase Dashboard -> SQL Editor -> New Query -> paste -> Run
-- ============================================================

-- 1) Make sure the API roles can reach the schema
grant usage on schema public to anon, authenticated, service_role;

-- 2) Give the service role (used by the server) full access to every table
grant all privileges on all tables in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

-- 3) Apply the same for any table created later
alter default privileges in schema public grant all on tables to service_role;
alter default privileges in schema public grant all on sequences to service_role;

-- 4) Make sure row level security is on for all app tables.
--    The service role bypasses RLS, so the site keeps working while
--    everything else stays locked out.
alter table public.members          enable row level security;
alter table public.saved_ids        enable row level security;
alter table public.site_settings    enable row level security;
alter table public.feedbacks        enable row level security;
alter table public.contact_messages enable row level security;

-- ============================================================
-- VERIFY — the result of this query should list service_role
-- with ALL privileges on all five tables.
-- ============================================================
select
  c.relname                               as table_name,
  coalesce(r.rolname, 'PUBLIC')           as role,
  c.relrowsecurity                        as rls_enabled,
  has_table_privilege(coalesce(r.rolname, 'public'), c.oid, 'SELECT') as can_select,
  has_table_privilege(coalesce(r.rolname, 'public'), c.oid, 'INSERT') as can_insert,
  has_table_privilege(coalesce(r.rolname, 'public'), c.oid, 'UPDATE') as can_update,
  has_table_privilege(coalesce(r.rolname, 'public'), c.oid, 'DELETE') as can_delete
from pg_class c
join pg_namespace n on n.oid = c.relnamespace
cross join (select unnest(array['anon','authenticated','service_role']) as rolname) r
left join pg_roles pr on pr.rolname = r.rolname
where n.nspname = 'public'
  and c.relname in ('members','saved_ids','site_settings','feedbacks','contact_messages')
order by c.relname, r.rolname;
