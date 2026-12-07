-- ============================================================
--  CeylonTraders — extra admin accounts
--  Run this once in the Supabase SQL editor.
--  The owner account (ADMIN_EMAIL / ADMIN_PASSWORD) always works
--  and always has full access; rows here are team members with a
--  limited set of sections.
-- ============================================================

create table if not exists public.admins (
  id            uuid primary key default gen_random_uuid(),
  name          text,
  email         text not null unique,
  password_hash text not null,
  sections      jsonb not null default '[]'::jsonb,
  is_owner      boolean not null default false,
  created_at    timestamptz not null default now()
);

create index if not exists admins_email_idx on public.admins (lower(email));

alter table public.admins enable row level security;

-- Only the service role (the site's API routes) touches this table.
-- No anon / authenticated policies on purpose.

-- Sections an admin can be given:
--   dashboard, members, approve, ids, messages, feedbacks,
--   livechats, analysis, ai, email, appearance
