-- ============================================================
-- CeylonTraders — "Analyze Discussion"
-- Existing members share chart analysis (image + write-up),
-- everyone comments, admin approves, images auto-expire.
-- Run once in the Supabase SQL editor (safe to re-run).
-- ============================================================

-- 1) Settings ------------------------------------------------
alter table public.site_settings add column if not exists analysis_enabled      boolean default true;
alter table public.site_settings add column if not exists analysis_auto_approve boolean default false;
alter table public.site_settings add column if not exists analysis_review boolean default false;
alter table public.site_settings add column if not exists analysis_image_days   int     default 7;
alter table public.site_settings add column if not exists analysis_enabled_roles text   default 'existing';

-- 2) Posts ---------------------------------------------------
create table if not exists public.analysis_posts (
  id               uuid primary key default gen_random_uuid(),
  member_id        uuid,
  member_name      text not null,
  title            text not null,
  platform         text default '',
  pair             text default '',
  timeframe        text default '',
  direction        text not null default 'neutral' check (direction in ('buy', 'sell', 'neutral')),
  body             text not null,
  image            text default '',                       -- small data-URL image
  image_expires_at timestamptz default (now() + interval '7 days'),
  status           text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  admin_note       text default '',
  created_at       timestamptz not null default now(),
  approved_at      timestamptz
);

-- 3) Comments (the chat under each analysis) ------------------
create table if not exists public.analysis_comments (
  id          uuid primary key default gen_random_uuid(),
  post_id     uuid not null references public.analysis_posts(id) on delete cascade,
  member_id   uuid,
  member_name text not null,
  body        text not null,
  created_at  timestamptz not null default now()
);

create index if not exists idx_analysis_status    on public.analysis_posts (status, created_at desc);
create index if not exists idx_analysis_member    on public.analysis_posts (member_id);
create index if not exists idx_analysis_comments  on public.analysis_comments (post_id, created_at);

-- 4) Lock down (API routes use the service role) --------------
alter table public.analysis_posts    enable row level security;
alter table public.analysis_comments enable row level security;

-- 5) Helper: wipe expired images (can also be run from a cron) -
create or replace function public.ceylon_expire_analysis_images()
returns void language sql as $$
  update public.analysis_posts
     set image = '',
         image_expires_at = null
   where image <> ''
     and image_expires_at is not null
     and image_expires_at < now();
$$;
