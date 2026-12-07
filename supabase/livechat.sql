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
