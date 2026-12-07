-- ============================================================
-- CeylonTraders — Analyze Discussion v2
--   • replies to comments (one level deep)
--   • likes on comments (one like per member)
--
-- Supabase Dashboard -> SQL Editor -> New Query -> paste -> Run.
-- Safe to run more than once.
-- ============================================================

-- 1) Replies -------------------------------------------------
alter table public.analysis_comments
  add column if not exists parent_id uuid references public.analysis_comments(id) on delete cascade;

create index if not exists idx_analysis_comments_parent
  on public.analysis_comments (parent_id);

-- 2) Comment likes -------------------------------------------
create table if not exists public.analysis_comment_likes (
  comment_id uuid not null references public.analysis_comments(id) on delete cascade,
  member_id  uuid not null,
  created_at timestamptz not null default now(),
  primary key (comment_id, member_id)
);

create index if not exists idx_analysis_likes_comment
  on public.analysis_comment_likes (comment_id);

-- 3) Lock down + permissions (the server uses the service role)
alter table public.analysis_comment_likes enable row level security;
grant all privileges on public.analysis_comment_likes to service_role;

alter default privileges in schema public grant all on tables to service_role;
