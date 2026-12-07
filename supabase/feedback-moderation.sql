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
