-- CeylonTraders — site background colours (Round 30)
-- Run this once in Supabase → SQL Editor, or just run INSTALL-ALL.sql again.
-- Both statements are safe to repeat.

alter table public.site_settings add column if not exists bg_colors     text default '#cfe0ff,#e7d9ff,#cdf2e6,#ffdfeb';
alter table public.site_settings add column if not exists bg_brightness int  default 45;

-- the four default colours / middle brightness
update public.site_settings
   set bg_colors     = coalesce(nullif(bg_colors, ''), '#cfe0ff,#e7d9ff,#cdf2e6,#ffdfeb'),
       bg_brightness = coalesce(bg_brightness, 45)
 where id = 1;
