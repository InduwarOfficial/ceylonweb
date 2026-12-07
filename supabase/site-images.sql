-- ============================================================
--  CeylonTraders — replaceable site pictures (Admin → Images)
-- ============================================================

alter table public.site_settings
  add column if not exists ui_images jsonb not null default '{}'::jsonb;
