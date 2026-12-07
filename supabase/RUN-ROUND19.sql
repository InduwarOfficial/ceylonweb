-- ============================================================
--  CeylonTraders — SQL for rounds 18 + 19
--  Supabase → SQL Editor → New query → paste all of this → Run
--  Safe to run more than once (everything is "if not exists").
-- ============================================================

-- ---------- 1) Extra admin accounts (Admin → Admins) ----------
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
grant all on public.admins to service_role;

-- ---------- 2) Account creation guidance videos (home page) ----------
create table if not exists public.guide_videos (
  id          uuid primary key default gen_random_uuid(),
  platform    text not null default 'Exness',
  title       text,
  thumbnail   text,
  youtube_url text not null,
  clicks      int  not null default 0,
  position    int  not null default 0,
  created_at  timestamptz not null default now()
);
create index if not exists guide_videos_created_idx on public.guide_videos (created_at desc);
alter table public.guide_videos enable row level security;
grant all on public.guide_videos to service_role;
grant select on public.guide_videos to anon, authenticated;

-- ---------- 3) Replaceable site pictures (Admin → Images) ----------
alter table public.site_settings
  add column if not exists ui_images jsonb not null default '{}'::jsonb;

-- ---------- 4) Custom hero background logo (Admin → Appearance) ----------
alter table public.site_settings
  add column if not exists hero_logo_url text;

-- ---------- 5) Hero logo brightness slider (Admin → Appearance) ----------
alter table public.site_settings
  add column if not exists hero_logo_opacity int default 8;

-- ---------- check: what you should see ----------
select 'admins'        as table_name, count(*) from public.admins
union all
select 'guide_videos',  count(*) from public.guide_videos;

select column_name, data_type
from information_schema.columns
where table_name = 'site_settings'
  and column_name in ('ui_images', 'hero_logo_url', 'hero_logo_opacity')
order by column_name;
