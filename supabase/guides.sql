-- ============================================================
--  CeylonTraders — Account Creation Guidance videos
--  Run once in the Supabase SQL editor.
-- ============================================================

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
