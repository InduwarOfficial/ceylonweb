-- ============================================================================
--  CeylonTraders — COMPLETE DATABASE SETUP (one file, run once)
--
--  Supabase Dashboard  ->  SQL Editor  ->  New query
--  Paste ALL of this file  ->  press Run.
--
--  Every statement is idempotent: running it again later is harmless.
--  It covers everything the site uses:
--     members · saved IDs · site settings · feedback · contact messages
--     live chat (bot + admin) · analyze discussion (posts, replies, likes)
--     admin accounts with per-section access · account-creation videos
--     replaceable site pictures · permissions / RLS
--
--  At the very end there is a CHECK section — it prints what actually
--  exists, so you can see at a glance that everything landed.
--
--  ROUND 30 ADDITIONS (already inside this file, nothing else to run):
--     site_settings.bg_colors      -> Admin → Appearance, site background colours
--     site_settings.bg_brightness  -> Admin → Appearance, colour brightness
--     site_settings.contact_email  -> Admin → Email, contact messages address
--     site_settings.market_bg_intensity -> Admin → Appearance, candle backdrop
--     helpers for the analyze discussion (image expiry function + indexes)
--
--  ROUND 31 ADDITIONS (inside this file):
--     site_settings.market_candle_size   -> candle chart size
--     site_settings.market_candle_speed  -> candle chart pace
--     site_settings.approval_email       -> separate inbox for approval requests
--     site_settings.stat_*               -> the hero numbers (1000+, 5, 24/7, Free)
--     site_settings.home_bg_colors       -> separate colour wash for the home page
-- ============================================================================


-- ============================================================================
--  0. Basics
-- ============================================================================
grant usage on schema public to anon, authenticated, service_role;
grant all privileges on all tables    in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;
alter default privileges in schema public grant all on tables    to service_role;
alter default privileges in schema public grant all on sequences to service_role;


-- ============================================================================
--  1. Members  (new + existing accounts)
-- ============================================================================
create table if not exists public.members (
  id              uuid primary key default gen_random_uuid(),
  name            text not null,
  email           text not null unique,
  phone           text not null,
  city            text not null,
  birthday        date not null,
  password_hash   text not null,
  member_type     text not null check (member_type in ('new', 'existing')),
  platform        text,
  platform_id     text,
  avatar          text,
  is_enabled      boolean not null default true,
  approval_status text not null default 'approved'
                  check (approval_status in ('approved', 'pending', 'rejected')),
  created_at      timestamptz not null default now()
);

-- tables created by an earlier version may miss a column
alter table public.members add column if not exists avatar          text;
alter table public.members add column if not exists platform        text;
alter table public.members add column if not exists platform_id     text;
alter table public.members add column if not exists approval_status text default 'approved';
alter table public.members add column if not exists is_enabled      boolean default true;

-- ROUND 53: where the member lives, and whether the email is confirmed
alter table public.members add column if not exists country         text default 'Sri Lanka';
alter table public.members add column if not exists province        text;
-- default true: members who were already here are left alone, and a new
-- registration explicitly writes false so it can be confirmed
alter table public.members add column if not exists email_verified  boolean not null default true;
alter table public.members add column if not exists email_verified_at timestamptz;

-- the five platforms we support
alter table public.members drop constraint if exists members_platform_check;
alter table public.members
  add constraint members_platform_check
  check (platform is null or platform in ('Exness', 'Neex', 'Binance', 'Mexc', 'Weex'));

create index if not exists idx_members_email    on public.members (email);
create index if not exists idx_members_approval on public.members (approval_status);


-- ============================================================================
--  2. Saved IDs  (verified platform IDs, Admin -> Saved IDs)
-- ============================================================================
create table if not exists public.saved_ids (
  id          uuid primary key default gen_random_uuid(),
  platform    text not null,
  platform_id text not null,
  created_at  timestamptz not null default now(),
  unique (platform, platform_id)
);

alter table public.saved_ids drop constraint if exists saved_ids_platform_check;
alter table public.saved_ids
  add constraint saved_ids_platform_check
  check (platform in ('Exness', 'Neex', 'Binance', 'Mexc', 'Weex'));

create index if not exists idx_saved_ids_lookup on public.saved_ids (platform, platform_id);


-- ============================================================================
--  3. Site settings  (one row: id = 1)
-- ============================================================================
create table if not exists public.site_settings (
  id int primary key check (id = 1),
  admin_email text default 'ceylontraders379@gmail.com',
  smtp_host   text default '',
  smtp_port   int  default 587,
  smtp_user   text default '',
  smtp_pass   text default '',
  smtp_from   text default '',
  smtp_secure boolean default false,
  updated_at  timestamptz not null default now()
);

insert into public.site_settings (id, admin_email)
values (1, 'ceylontraders379@gmail.com')
on conflict (id) do nothing;

-- email / contact
alter table public.site_settings add column if not exists contact_email     text;
alter table public.site_settings add column if not exists livechat_email    text default '';

-- AI assistant + live chat
alter table public.site_settings add column if not exists gemini_api_key    text default '';
alter table public.site_settings add column if not exists gemini_model      text default 'gemini-2.5-flash';
alter table public.site_settings add column if not exists bot_name          text default 'CeylonTraders Assistant';
alter table public.site_settings add column if not exists bot_avatar        text default '';
alter table public.site_settings add column if not exists bot_greeting      text default '';
alter table public.site_settings add column if not exists bot_instructions  text default '';
alter table public.site_settings add column if not exists livechat_online   boolean default true;

-- analyze discussion
alter table public.site_settings add column if not exists analysis_enabled      boolean default true;
alter table public.site_settings add column if not exists analysis_review       boolean default false;
alter table public.site_settings add column if not exists analysis_auto_approve boolean default true;
alter table public.site_settings add column if not exists analysis_image_days   int     default 7;
alter table public.site_settings add column if not exists analysis_enabled_roles text   default 'existing';

-- feedback moderation
alter table public.site_settings add column if not exists feedback_review boolean default true;

-- appearance (Admin -> Appearance)
alter table public.site_settings add column if not exists hero_logo_opacity int  default 8;
alter table public.site_settings add column if not exists hero_logo_url     text default '';

-- market candlestick backdrop (Admin -> Appearance)
alter table public.site_settings add column if not exists market_bg_intensity int default 30;

-- replaceable pictures (Admin -> Images)
alter table public.site_settings add column if not exists ui_images jsonb not null default '{}'::jsonb;

-- site background wash (Admin -> Appearance)
alter table public.site_settings add column if not exists bg_colors     text default '#cfe0ff,#e7d9ff,#cdf2e6,#ffdfeb';
alter table public.site_settings add column if not exists bg_brightness int  default 45;

-- candle chart behind the sections (Admin -> Appearance)
alter table public.site_settings add column if not exists market_candle_size  int default 100;
alter table public.site_settings add column if not exists market_candle_speed int default 50;

-- one inbox per email type (Admin -> Email)
alter table public.site_settings add column if not exists approval_email text default '';

-- the four numbers in the hero stat strip (Admin -> Appearance)
alter table public.site_settings add column if not exists stat_members   text default '1000+';
alter table public.site_settings add column if not exists stat_platforms text default '5';
alter table public.site_settings add column if not exists stat_support   text default '24/7';
alter table public.site_settings add column if not exists stat_join      text default 'Free';

-- the home page gets its own background wash (empty = reuse the site colours)
alter table public.site_settings add column if not exists home_bg_colors     text default '';
alter table public.site_settings add column if not exists home_bg_brightness int  default 45;

-- make sure nothing is left waiting on review
update public.site_settings
   set analysis_review = false,
       analysis_auto_approve = true
 where id = 1
   and analysis_auto_approve is distinct from true;


-- ============================================================================
--  4. Feedback  (pending -> published, Admin -> Feedback)
-- ============================================================================
create table if not exists public.feedbacks (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  email       text not null,
  rating      int  not null default 5 check (rating >= 1 and rating <= 5),
  message     text not null,
  created_at  timestamptz not null default now()
);

alter table public.feedbacks add column if not exists avatar      text;
alter table public.feedbacks add column if not exists status      text default 'pending';
alter table public.feedbacks add column if not exists approved_at timestamptz;
alter table public.feedbacks add column if not exists updated_at  timestamptz;

-- anything already on the site stays visible
update public.feedbacks
   set status = 'published',
       approved_at = coalesce(approved_at, created_at)
 where status is null;

create index if not exists idx_feedbacks_status on public.feedbacks (status, created_at desc);


-- ============================================================================
--  5. Contact messages  (Admin -> Messages)
-- ============================================================================
create table if not exists public.contact_messages (
  id         uuid primary key default gen_random_uuid(),
  name       text not null,
  email      text not null,
  subject    text default '',
  message    text not null,
  created_at timestamptz not null default now()
);


-- ============================================================================
--  6. Live chat  (visitor <-> admin, Admin -> Live Chats)
-- ============================================================================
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

create table if not exists public.chat_messages (
  id         uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.chat_sessions(id) on delete cascade,
  sender     text not null check (sender in ('member', 'admin', 'system')),
  body       text not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_chat_messages_session on public.chat_messages (session_id, created_at);
create index if not exists idx_chat_sessions_status  on public.chat_sessions (status, updated_at desc);


-- ============================================================================
--  7. Analyze Discussion  (posts + comments + replies + likes)
-- ============================================================================
create table if not exists public.analysis_posts (
  id               uuid primary key default gen_random_uuid(),
  member_id        uuid,
  member_name      text not null,
  member_avatar    text,
  title            text not null,
  platform         text default '',
  pair             text default '',
  timeframe        text default '',
  direction        text not null default 'neutral'
                   check (direction in ('buy', 'sell', 'neutral')),
  body             text not null,
  image            text default '',
  image_expires_at timestamptz default (now() + interval '7 days'),
  status           text not null default 'pending'
                   check (status in ('pending', 'approved', 'rejected')),
  admin_note       text default '',
  created_at       timestamptz not null default now(),
  approved_at      timestamptz
);

create table if not exists public.analysis_comments (
  id            uuid primary key default gen_random_uuid(),
  post_id       uuid not null references public.analysis_posts(id) on delete cascade,
  member_id     uuid,
  member_name   text not null,
  member_avatar text,
  body          text not null,
  created_at    timestamptz not null default now()
);

alter table public.analysis_posts    add column if not exists member_avatar text;
alter table public.analysis_comments add column if not exists member_avatar text;
alter table public.analysis_comments
  add column if not exists parent_id uuid references public.analysis_comments(id) on delete cascade;

create table if not exists public.analysis_comment_likes (
  comment_id uuid not null references public.analysis_comments(id) on delete cascade,
  member_id  uuid not null,
  created_at timestamptz not null default now(),
  primary key (comment_id, member_id)
);

create index if not exists idx_analysis_status          on public.analysis_posts (status, created_at desc);
create index if not exists idx_analysis_member          on public.analysis_posts (member_id);
create index if not exists idx_analysis_comments_post   on public.analysis_comments (post_id, created_at);
create index if not exists idx_analysis_comments_parent on public.analysis_comments (parent_id);
create index if not exists idx_analysis_likes_comment   on public.analysis_comment_likes (comment_id);

-- chart screenshots fade out after a few days even if nobody opens the page
create or replace function public.ceylon_expire_analysis_images()
returns void language sql as $$
  update public.analysis_posts
     set image = '',
         image_expires_at = null
   where image <> ''
     and image_expires_at is not null
     and image_expires_at < now();
$$;

-- ROUND 53: "Do You Want Quickly Share?" — the member asks for a fast approval
alter table public.analysis_posts add column if not exists quick_share boolean not null default false;
alter table public.analysis_posts add column if not exists member_email text;

-- publish anything still waiting from before
update public.analysis_posts
   set status = 'approved',
       approved_at = coalesce(approved_at, now())
 where status = 'pending'
   and exists (select 1 from public.site_settings s where s.id = 1 and s.analysis_review = false);


-- ============================================================================
--  8. Admin accounts  (Admin -> Admins, per-section access)
-- ============================================================================
create table if not exists public.admins (
  id            uuid primary key default gen_random_uuid(),
  name          text,
  email         text not null unique,
  password_hash text not null,
  sections      jsonb not null default '[]'::jsonb,
  is_owner      boolean not null default false,
  created_at    timestamptz not null default now()
);

-- ROUND 53: admins are disabled instead of deleted
alter table public.admins add column if not exists is_disabled boolean not null default false;

create index if not exists admins_email_idx on public.admins (lower(email));

-- sections an admin can be given:
--   dashboard · members · approve · ids · messages · feedbacks · livechats
--   analysis · guides · ai · email · appearance · images


-- ============================================================================
--  9. Account creation guidance videos  (home page section)
-- ============================================================================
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


-- ============================================================================
--  9b. LESSONS — the admin posts a video lesson (name, thumbnail, YouTube
--      link), members watch it and ask questions under it, the admin
--      answers from the console.
-- ============================================================================
create table if not exists public.lessons (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  thumbnail   text default '',
  youtube_url text not null,
  summary     text default '',
  position    int  not null default 0,
  published   boolean not null default true,
  created_at  timestamptz not null default now()
);

create table if not exists public.lesson_questions (
  id           uuid primary key default gen_random_uuid(),
  lesson_id    uuid not null references public.lessons(id) on delete cascade,
  member_id    uuid,
  member_name  text default '',
  member_email text default '',
  body         text not null,
  created_at   timestamptz not null default now()
);

create table if not exists public.lesson_replies (
  id          uuid primary key default gen_random_uuid(),
  question_id uuid not null references public.lesson_questions(id) on delete cascade,
  author      text not null default 'admin',
  author_name text default 'CeylonTraders',
  body        text not null,
  created_at  timestamptz not null default now()
);

create index if not exists lessons_created_idx        on public.lessons (created_at desc);
create index if not exists lesson_questions_lesson_idx on public.lesson_questions (lesson_id, created_at);
create index if not exists lesson_replies_question_idx on public.lesson_replies (question_id, created_at);

-- ----------------------------------------------------------------------------
--  9c. EDUCATIONAL PDFs — the admin uploads a PDF (title, note, the file
--      itself) and chooses who gets it: existing members, new members, or
--      both. Members see it in their dashboard and download it.
-- ----------------------------------------------------------------------------
create table if not exists public.education_pdfs (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text default '',
  audience    text not null default 'both',   -- 'existing' | 'new' | 'both'
  file_name   text default 'lesson.pdf',
  mime_type   text default 'application/pdf',
  size_bytes  int  not null default 0,
  file_data   text not null,                  -- the PDF itself, base64 encoded
  position    int  not null default 0,
  published   boolean not null default true,
  created_at  timestamptz not null default now()
);

create index if not exists education_pdfs_created_idx on public.education_pdfs (created_at desc);

-- download switch per PDF (the admin sets it when uploading)
alter table public.education_pdfs
  add column if not exists allow_download boolean not null default true;

-- which PDFs a member has already opened (drives the "new" dot)
create table if not exists public.pdf_reads (
  id         uuid primary key default gen_random_uuid(),
  pdf_id     uuid not null references public.education_pdfs(id) on delete cascade,
  member_id  uuid not null,
  created_at timestamptz not null default now(),
  unique (pdf_id, member_id)
);

create index if not exists pdf_reads_member_idx on public.pdf_reads (member_id);

-- ----------------------------------------------------------------------------
--  9d. EVENTS — community events the admin publishes. They show on the site
--      and in the member dashboard.
-- ----------------------------------------------------------------------------
create table if not exists public.events (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  description text default '',
  location    text default '',
  event_date  timestamptz,
  image       text default '',
  link        text default '',
  published   boolean not null default true,
  position    int  not null default 0,
  created_at  timestamptz not null default now()
);

create index if not exists events_date_idx on public.events (event_date);

-- ----------------------------------------------------------------------------
--  9e. SIGNALS — a trade idea the admin writes once and emails to members.
--      Editing a saved signal can email the change again; that second mail is
--      sent as a reply to the first, so one signal stays one inbox thread.
-- ----------------------------------------------------------------------------
create table if not exists public.signals (
  id              uuid primary key default gen_random_uuid(),
  currency        text not null,
  direction       text not null default 'BUY',
  entry_price     text default '',
  take_profit_1   text default '',
  take_profit_2   text default '',
  take_profit_3   text default '',
  stop_loss       text default '',
  audience        text not null default 'both',
  subject         text default '',
  email_thread_id text default '',
  send_count      int  not null default 0,
  last_sent_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index if not exists signals_created_idx on public.signals (created_at desc);

-- ----------------------------------------------------------------------------
--  9f. Who a lesson is for (new members / existing members / both) — the same
--      switch the PDF library and signals use.
-- ----------------------------------------------------------------------------
alter table public.lessons
  add column if not exists audience text not null default 'both';

-- ----------------------------------------------------------------------------
--  9g. EVENT PHOTOS — an event can carry one picture or a whole set. Each
--      photo can be liked by a signed-in member (one like per member).
-- ----------------------------------------------------------------------------
create table if not exists public.event_images (
  id         uuid primary key default gen_random_uuid(),
  event_id   uuid not null references public.events(id) on delete cascade,
  data       text not null,
  position   int  not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists event_images_event_idx on public.event_images (event_id, position);

create table if not exists public.event_likes (
  id         uuid primary key default gen_random_uuid(),
  image_id   uuid not null references public.event_images(id) on delete cascade,
  member_id  uuid not null,
  created_at timestamptz not null default now(),
  unique (image_id, member_id)
);

create index if not exists event_likes_image_idx on public.event_likes (image_id);



-- ============================================================================
--  10. Permissions + row level security
--      The site talks to the database with the service_role key only,
--      so RLS keeps every table closed to everyone else.
-- ============================================================================
alter table public.members                enable row level security;
alter table public.saved_ids              enable row level security;
alter table public.site_settings          enable row level security;
alter table public.feedbacks              enable row level security;
alter table public.contact_messages       enable row level security;
alter table public.chat_sessions          enable row level security;
alter table public.chat_messages          enable row level security;
alter table public.analysis_posts         enable row level security;
alter table public.analysis_comments      enable row level security;
alter table public.analysis_comment_likes enable row level security;
alter table public.admins                 enable row level security;
alter table public.guide_videos           enable row level security;
alter table public.lessons                enable row level security;
alter table public.lesson_questions       enable row level security;
alter table public.lesson_replies         enable row level security;
alter table public.education_pdfs         enable row level security;
alter table public.pdf_reads             enable row level security;
alter table public.events                 enable row level security;
alter table public.signals                enable row level security;
alter table public.event_images           enable row level security;
alter table public.event_likes            enable row level security;

grant all privileges on all tables    in schema public to service_role;
grant all privileges on all sequences in schema public to service_role;

-- the home page reads the guide videos with the public key
grant select on public.guide_videos to anon, authenticated;


-- ============================================================================
--  11. CHECK — what you should see after a successful run
-- ============================================================================
select 'members'                as table_name, count(*) as rows from public.members
union all select 'saved_ids',              count(*) from public.saved_ids
union all select 'site_settings',          count(*) from public.site_settings
union all select 'feedbacks',              count(*) from public.feedbacks
union all select 'contact_messages',       count(*) from public.contact_messages
union all select 'chat_sessions',          count(*) from public.chat_sessions
union all select 'chat_messages',          count(*) from public.chat_messages
union all select 'analysis_posts',         count(*) from public.analysis_posts
union all select 'analysis_comments',      count(*) from public.analysis_comments
union all select 'analysis_comment_likes', count(*) from public.analysis_comment_likes
union all select 'admins',                 count(*) from public.admins
union all select 'guide_videos',           count(*) from public.guide_videos
union all select 'lessons',                count(*) from public.lessons
union all select 'lesson_questions',       count(*) from public.lesson_questions
union all select 'lesson_replies',         count(*) from public.lesson_replies
union all select 'education_pdfs',         count(*) from public.education_pdfs
union all select 'pdf_reads',              count(*) from public.pdf_reads
union all select 'events',                 count(*) from public.events
union all select 'signals',                count(*) from public.signals
union all select 'event_images',           count(*) from public.event_images
union all select 'event_likes',            count(*) from public.event_likes
order by table_name;

-- every settings column the site expects (should be 39 rows)
select column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and table_name = 'site_settings'
  and column_name in (
    'admin_email','contact_email','livechat_email','smtp_host','smtp_port',
    'smtp_user','smtp_pass','smtp_from','smtp_secure',
    'gemini_api_key','gemini_model','bot_name','bot_avatar','bot_greeting',
    'bot_instructions','livechat_online',
    'analysis_enabled','analysis_review','analysis_auto_approve',
    'analysis_image_days','analysis_enabled_roles',
    'feedback_review','hero_logo_opacity','hero_logo_url','ui_images','market_bg_intensity',
    'bg_colors','bg_brightness',
    'market_candle_size','market_candle_speed','approval_email',
    'stat_members','stat_platforms','stat_support','stat_join',
    'home_bg_colors','home_bg_brightness',
    'verify_email','verify_enabled','verify_minutes','quick_share_email','quick_share_enabled',
    'sender_email','sender_name'
  )
order by column_name;

-- ============================================================================
--  20. Email verification codes  (ROUND 53)
--      A member registers, we email a 6 digit code, the dashboard asks for it.
-- ============================================================================
create table if not exists public.member_verifications (
  id         uuid primary key default gen_random_uuid(),
  member_id  uuid not null references public.members(id) on delete cascade,
  code       text not null,
  attempts   int  not null default 0,
  used       boolean not null default false,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

create index if not exists member_verifications_member_idx
  on public.member_verifications (member_id, created_at desc);

alter table public.member_verifications enable row level security;

-- settings for the verification + quick share emails
alter table public.site_settings add column if not exists verify_email          text;
alter table public.site_settings add column if not exists verify_enabled        boolean not null default true;
alter table public.site_settings add column if not exists verify_minutes        int  not null default 30;
alter table public.site_settings add column if not exists quick_share_email     text;
alter table public.site_settings add column if not exists quick_share_enabled   boolean not null default true;

-- ROUND 53 — the sender every email leaves with (empty email = the SMTP user)
alter table public.site_settings add column if not exists sender_email   text;
alter table public.site_settings add column if not exists sender_name    text default 'CeylonTraders';

-- count the new tables too
select 'member_verifications', count(*) from public.member_verifications;

-- ============================================================================
--  21. Mail accounts  (ROUND 53)
--      One Gmail account used to send everything. Now each kind of email can
--      have its own SMTP account: approvals from one mailbox, contact messages
--      from another, member verification codes from a third, and so on.
--      site_settings.mail_routes maps a purpose -> mail_accounts.id
-- ============================================================================
create table if not exists public.mail_accounts (
  id           uuid primary key default gen_random_uuid(),
  name         text not null,
  host         text not null default '',
  port         int  not null default 587,
  username     text default '',
  password     text default '',
  secure       boolean not null default false,
  sender_name  text default 'CeylonTraders',
  sender_email text default '',
  reply_to     text default '',
  is_default   boolean not null default false,
  enabled      boolean not null default true,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz
);

alter table public.mail_accounts enable row level security;

-- only one account can be the default one
create unique index if not exists mail_accounts_one_default
  on public.mail_accounts (is_default) where is_default;

-- purpose -> account id  ({} = every email uses the default account)
alter table public.site_settings add column if not exists mail_routes jsonb not null default '{}'::jsonb;

-- everything the site expects to exist, in one place
select 'mail_accounts', count(*) from public.mail_accounts;

-- ============================================================================
--  22. One trading account, one member  (ROUND 53)
--      A platform ID is compared without case and without stray spaces, and
--      without caring which platform it came from. Rejected registrations are
--      left out of the rule so a member can fix a mistake and try again.
-- ============================================================================
alter table public.members
  add column if not exists platform_id_key text
  generated always as (
    nullif(upper(regexp_replace(coalesce(platform_id, ''), '\s+', '', 'g')), '')
  ) stored;

-- if old rows already share an ID the index cannot be built: say so and carry on
do $block$
begin
  begin
    execute $sql$
      create unique index if not exists members_platform_id_key_unique
        on public.members (platform_id_key)
        where platform_id_key is not null and approval_status <> 'rejected'
    $sql$;
  exception
    when others then
      raise notice 'platform_id_key index skipped: %', sqlerrm;
  end;
end $block$;

-- ============================================================================
--  23. PNL board  (ROUND 61)
--      One row per trading result: the date, the pips, the money it made on a
--      0.01 lot, and the screenshots that prove it. The home page reads the
--      rows; the pictures are served by /api/pnl/image to signed-in members
--      only, so a visitor can never open one.
-- ============================================================================
create table if not exists public.pnl_entries (
  id         uuid primary key default gen_random_uuid(),
  trade_date date,
  pips       numeric not null default 0,
  profit     numeric not null default 0,
  note       text default '',
  published  boolean not null default true,
  position   int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists pnl_entries_date_idx on public.pnl_entries (trade_date desc);

create table if not exists public.pnl_images (
  id         uuid primary key default gen_random_uuid(),
  entry_id   uuid not null references public.pnl_entries(id) on delete cascade,
  data       text not null,
  position   int not null default 0,
  created_at timestamptz not null default now()
);

create index if not exists pnl_images_entry_idx on public.pnl_images (entry_id, position);

alter table public.pnl_entries enable row level security;
alter table public.pnl_images  enable row level security;

grant all privileges on public.pnl_entries to service_role;
grant all privileges on public.pnl_images  to service_role;

-- ============================================================================
--  Done. Nothing else to run.
-- ============================================================================

-- ----------------------------------------------------------------------------
--  Last line, always: refresh Supabase's schema cache so the site sees any new
--  table the moment this script finishes.
-- ----------------------------------------------------------------------------
notify pgrst, 'reload schema';
