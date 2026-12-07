-- ============================================================
-- CeylonTraders — Round 10: member profile pictures + contact email
--
-- Run this once in Supabase Dashboard -> SQL Editor -> New Query.
-- Safe to run more than once (every statement is idempotent).
--
-- Adds:
--   members.avatar                  -> the member's profile picture (256 px JPEG data URL)
--   feedbacks.avatar                -> snapshot of the picture shown on the feedback card
--   analysis_posts.member_avatar    -> picture shown next to an analysis post
--   analysis_comments.member_avatar -> picture shown next to an analysis comment
--   site_settings.contact_email     -> separate address for contact-form notifications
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

-- ============================================================
-- OPTIONAL: nothing to fill in here — the contact address is set
-- in the admin panel at  /admin -> Email -> "Contact form notifications".
-- ============================================================

-- ============================================================
-- VERIFY — this should list all five new columns.
-- ============================================================
select table_name, column_name, data_type
from information_schema.columns
where table_schema = 'public'
  and (
    (table_name = 'members'           and column_name = 'avatar')          or
    (table_name = 'feedbacks'         and column_name = 'avatar')          or
    (table_name = 'analysis_posts'    and column_name = 'member_avatar')   or
    (table_name = 'analysis_comments' and column_name = 'member_avatar')   or
    (table_name = 'site_settings'     and column_name = 'contact_email') or
    (table_name = 'site_settings'     and column_name = 'hero_logo_opacity') or
    (table_name = 'site_settings'     and column_name = 'hero_logo_url')
  )
order by table_name, column_name;


-- ============================================================
-- Done. Nothing else to run.
-- ============================================================
