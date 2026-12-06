-- ============================================================
-- CeylonTraders - Supabase Database Schema
-- Supabase Dashboard -> SQL Editor -> New Query -> මේක paste කරලා Run කරන්න
-- ============================================================

-- 1) Members (New + Existing Members ඔක්කොම)
create table if not exists public.members (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null unique,
  phone text not null,
  city text not null,
  birthday date not null,
  password_hash text not null,
  member_type text not null check (member_type in ('new', 'existing')),
  platform text check (platform in ('Exness', 'Neex', 'Mexc', 'Weex')),
  platform_id text,
  is_enabled boolean not null default true,
  approval_status text not null default 'approved'
    check (approval_status in ('approved', 'pending', 'rejected')),
  created_at timestamptz not null default now()
);

-- 2) Saved IDs (Admin Panel -> ID section එකෙන් manual add කරන IDs)
create table if not exists public.saved_ids (
  id uuid primary key default gen_random_uuid(),
  platform text not null check (platform in ('Exness', 'Neex', 'Mexc', 'Weex')),
  platform_id text not null,
  created_at timestamptz not null default now(),
  unique (platform, platform_id)
);

-- 3) Site Settings (Admin Email + SMTP Settings - Admin Panel එකෙන් වෙනස් කරන්න පුළුවන්)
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

-- 4) Feedbacks (Profit Members ලා දෙන Feedback)
create table if not exists public.feedbacks (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text not null,
  rating int not null default 5 check (rating >= 1 and rating <= 5),
  message text not null,
  created_at timestamptz not null default now()
);

-- 5) Contact Messages (Contact Page එකෙන් එන Messages)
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

-- Row Level Security ON කරන්න (Server එක service_role key එකෙන් access කරන නිසා ආරක්ෂිතයි)
alter table public.members enable row level security;
alter table public.saved_ids enable row level security;
alter table public.site_settings enable row level security;
alter table public.feedbacks enable row level security;
alter table public.contact_messages enable row level security;
