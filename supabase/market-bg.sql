-- ============================================================
--  CeylonTraders — candlestick market backdrop (Admin → Appearance)
-- ============================================================
alter table public.site_settings
  add column if not exists market_bg_intensity int default 30;
