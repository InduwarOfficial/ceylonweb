'use client';
import { useEffect } from 'react';

// Paints the market settings onto the document so every section can read them
// without each component fetching on its own.
//   --market-alpha : how strongly the candlestick backdrop shows
//   --market-speed : how fast it drifts
export default function MarketTint() {
  useEffect(() => {
    let alive = true;
    fetch('/api/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive) return;
        const raw = Number(d?.settings?.market_bg_intensity);
        const value = Number.isFinite(raw) ? Math.min(100, Math.max(0, raw)) : 30;
        const root = document.documentElement;
        root.style.setProperty('--market-alpha', String((value / 100) * 0.42));
        root.style.setProperty('--market-speed', `${Math.max(14, 62 - value * 0.42)}s`);
        root.dataset.market = value > 0 ? 'on' : 'off';
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return null;
}
