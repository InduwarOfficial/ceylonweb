-- ============================================================
-- CeylonTraders — ONE FILE, RUN ONCE
--
-- Supabase Dashboard -> SQL Editor -> New Query -> paste ALL of this -> Run.
-- Every statement is idempotent ("if not exists" / "if exists"), so running
-- it again later is harmless.
--
-- This brings a database up to date with every feature on the site:
--   members · saved IDs · site settings · feedback moderation · contact
--   live chat · analyse discussion (replies + likes) · permissions
-- ============================================================



-- ============================================================
-- 1. Core tables (members, saved IDs, site settings, feedback, contact messages)   (from supabase/schema.sql)
-- ============================================================

-- ============================================================
-- CeylonTraders — Supabase Database Schema
-- Run this in: Supabase Dashboard -> SQL Editor -> New Query
-- ============================================================

-- 1) Members (new + existing)
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  phone text not null,
  city text not null,
  birthday date not null,
  password_hash text not null,
  member_type text not null check (member_type in ('new', 'existing')),
  platform text check (platform in ('Exness', 'Neex', 'Mexc', 'Weex', 'Binance')),
  platform_id text,
  is_enabled boolean not null default true,
  approval_status text not null default 'approved'
    check (approval_status in ('approved', 'pending', 'rejected')),
  created_at timestamptz not null default now()
);

-- 2) Saved IDs (verified IDs added manually from Admin -> Saved IDs)
create table if not exists public.saved_ids (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('Exness', 'Neex', 'Mexc', 'Weex', 'Binance')),
  platform_id text not null,
  created_at timestamptz not null default now(),
  unique (platform, platform_id)
);

-- 3) Site settings (admin email + SMTP, editable from Admin -> Email)
create table if not exists public.site_settings (
  id int primary key check (id = 1),
  admin_email text default 'ceylontraders379@gmail.com',
  smtp_host text default '',
  smtp_port int default 587,
  smtp_user text default '',
  smtp_pass text default '',
  smtp_from text default '',
  smtp_secure boolean default false,
  updated_at timestamptz not null default now()
);

insert into public.site_settings (id, admin_email)
values (1, 'ceylontraders379@gmail.com')
on conflict (id) do nothing;

-- 4) Feedback submitted by members
create table if not exists public.feedbacks (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  rating int not null default 5 check (rating >= 1 and rating <= 5),
  message text not null,
  created_at timestamptz not null default now()
);

-- 5) Contact messages
create table if not exists public.contact_messages (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  subject text default '',
  message text not null,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_members_email on public.members (email);
create index if not exists idx_members_approval on public.members (approval_status);
create index if not exists idx_saved_ids_lookup on public.saved_ids (platform, platform_id);

-- Row Level Security: the server uses the service_role key, so RLS keeps the tables closed to everyone else.
alter table public.members enable row level security;
alter table public.saved_ids enable row level security;
alter table public.site_settings enable row level security;
alter table public.feedbacks enable row level security;
alter table public.contact_messages enable row level security;


-- ============================================================
-- 2. Binance as the fifth platform   (from supabase/add-binance.sql)
-- ============================================================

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


-- ============================================================
-- 3. Live chat sessions + messages   (from supabase/livechat.sql)
-- ============================================================

-- ============================================================
-- CeylonTraders — AI chatbot + live chat
-- Run this once in the Supabase SQL editor (safe to re-run).
-- ============================================================

-- 1) New settings columns -------------------------------------
alter table public.site_settings add column if not exists gemini_api_key    text default '';
alter table public.site_settings add column if not exists gemini_model      text default 'gemini-2.5-flash';
alter table public.site_settings add column if not exists bot_name          text default 'CeylonTraders Assistant';
alter table public.site_settings add column if not exists bot_avatar        text default '';
alter table public.site_settings add column if not exists bot_greeting      text default '';
alter table public.site_settings add column if not exists bot_instructions  text default '';
alter table public.site_settings add column if not exists livechat_email    text default '';
alter table public.site_settings add column if not exists livechat_online   boolean default true;

-- 2) Live chat sessions ---------------------------------------
create table if not exists public.chat_sessions (
  id         uuid primary key default gen_random_uuid(),
  token      text not null,
  name       text not null,
  email      text not null,
  reason     text not null,
  status     text not null default 'open' check (status in ('open', 'closed')),
  member_id  uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  closed_at  timestamptz
);

-- 3) Messages inside a session ---------------------------------
create table if not exists public.chat_messages (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.chat_sessions(id) on delete cascade,
  sender     text not null check (sender in ('member', 'admin', 'system')),
  body       text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_messages_session on public.chat_messages (session_id, created_at);
create index if not exists idx_chat_sessions_status  on public.chat_sessions (status, updated_at desc);

-- 4) Lock the tables down — only the service role (API routes) touches them
alter table public.chat_sessions  enable row level security;
alter table public.chat_messages  enable row level security;

-- 5) Keep the settings row in place
insert into public.site_settings (id) values (1) on conflict (id) do nothing;


-- ============================================================
-- 4. Analyze Discussion posts + comments   (from supabase/analysis.sql)
-- ============================================================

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


-- ============================================================
-- 5. Analysis: instant sharing (review switch off)   (from supabase/analysis-auto-share.sql)
-- ============================================================

-- CeylonTraders — Analyze Discussion: instant sharing
-- Run this once in Supabase → SQL Editor.
-- After this, an existing member's analysis is visible to every other existing
-- member the moment they publish it. The admin panel keeps a switch
-- ("Review new analyses before members see them") if you ever want to hold
-- posts back.

alter table public.site_settings
  add column if not exists analysis_review boolean default false;

-- make sure the existing settings row is in open, auto-shared mode
update public.site_settings
   set analysis_review = false,
       analysis_auto_approve = true
 where id = 1;

-- publish anything that is still waiting from before
update public.analysis_posts
   set status = 'approved',
       approved_at = coalesce(approved_at, now())
 where status = 'pending';


-- ============================================================
-- 6. Analysis: comment replies + likes   (from supabase/analysis-comments-v2.sql)
-- ============================================================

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


-- ============================================================
-- 7. Feedback moderation (pending → published)   (from supabase/feedback-moderation.sql)
-- ============================================================

-- ============================================================
-- CeylonTraders — Feedback moderation
--   • new feedback waits for the admin (pending → published)
--   • admin can edit, publish, unpublish and delete feedback
--
-- Supabase Dashboard -> SQL Editor -> New Query -> paste -> Run.
-- Safe to run more than once.
-- ============================================================

alter table public.feedbacks add column if not exists status      text default 'pending';
alter table public.feedbacks add column if not exists approved_at timestamptz;
alter table public.feedbacks add column if not exists updated_at  timestamptz;

alter table public.site_settings add column if not exists feedback_review boolean default true;

-- Everything that is already on the site stays visible; the admin can delete
-- the demo entries from Admin -> Feedback.
update public.feedbacks
   set status = 'published',
       approved_at = coalesce(approved_at, created_at)
 where status is null;

create index if not exists idx_feedbacks_status on public.feedbacks (status, created_at desc);


-- ============================================================
-- 8. Permissions + RLS   (from supabase/fix-permissions.sql)
-- ============================================================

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
-- 9. Profile pictures + contact email  (from supabase/profiles.sql)
-- ============================================================

-- 1) Member profile picture
alter table public.members
  add column if not exists avatar text;

-- 2) Picture snapshot on feedback cards
alter table public.feedbacks
  add column if not exists avatar text;

-- 3) Picture on Analysis posts + comments
alter table public.analysis_posts
  add column if not exists member_avatar text;

alter table public.analysis_comments
  add column if not exists member_avatar text;

-- 4) Hero background logo (Admin -> Appearance)
alter table public.site_settings
  add column if not exists hero_logo_opacity int default 8;

alter table public.site_settings
  add column if not exists hero_logo_url text;

-- 5) Separate notification address for the contact form
--    (falls back to site_settings.admin_email when empty)
alter table public.site_settings
  add column if not exists contact_email text;

-- The contact address itself is not set here — it is set in the admin
-- panel at  /admin -> Email -> "Contact form notifications".

-- VERIFY: this should list all five new columns.
select table_name, column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and (
    (table_name = 'members'           and column_name = 'avatar')        or
    (table_name = 'feedbacks'         and column_name = 'avatar')        or
    (table_name = 'analysis_posts'    and column_name = 'member_avatar') or
    (table_name = 'analysis_comments' and column_name = 'member_avatar') or
    (table_name = 'site_settings'     and column_name = 'contact_email') or
    (table_name = 'site_settings'     and column_name = 'hero_logo_opacity') or
    (table_name = 'site_settings'     and column_name = 'hero_logo_url')
  )
order by table_name, column_name;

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


-- ============================================================
-- Done. Nothing else to run.
-- ============================================================

-- ============================================================
-- 16) Extra admin accounts (Admin -> Admins)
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

grant all on public.admins to service_role;

-- ============================================================
-- 17) Account creation guidance videos (home page section)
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

-- ============================================================
-- 18) Replaceable site pictures (Admin -> Images)
-- ============================================================
alter table public.site_settings
  add column if not exists ui_images jsonb not null default '{}'::jsonb;
