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
