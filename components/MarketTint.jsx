'use client';
import { useEffect } from 'react';

// Paints the market settings onto the document so every section can read them
// without each component fetching on its own.
//   --market-alpha : how strongly the candlestick backdrop shows
//   --market-speed : how fast it drifts
//   --tape-speed   : how fast the live market tape crawls
//   --site-bg-1..4 : the four site background colours (Admin → Appearance)
//   --site-bg-strength : how strongly they show on the page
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
        root.style.setProperty('--market-alpha', String((value / 100) * 0.3));
        root.style.setProperty('--market-speed', `${Math.max(14, 62 - value * 0.42)}s`);
        root.style.setProperty('--tape-speed', `${Math.max(26, 104 - value * 0.78)}s`);
        root.dataset.market = value > 0 ? 'on' : 'off';

        /* ---- site background wash ---- */
        const rawColours = d?.settings?.bg_colors;
        const list = (Array.isArray(rawColours) ? rawColours : String(rawColours || '').split(','))
          .map((c) => String(c || '').trim())
          .filter((c) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c))
          .slice(0, 4);
        const colours = list.length ? list : ['#cfe0ff', '#e7d9ff', '#cdf2e6', '#ffdfeb'];
        colours.forEach((c, i) => root.style.setProperty(`--site-bg-${i + 1}`, c));
        // any slot the admin left empty reuses the previous colour so the wash stays even
        for (let i = colours.length; i < 4; i += 1) {
          root.style.setProperty(`--site-bg-${i + 1}`, colours[i % colours.length]);
        }
        const rawBright = Number(d?.settings?.bg_brightness);
        const bright = Number.isFinite(rawBright) ? Math.min(100, Math.max(0, rawBright)) : 45;
        root.style.setProperty('--site-bg-strength', String((bright / 100) * 0.8));
        root.dataset.sitebg = bright > 0 ? 'on' : 'off';
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  return null;
}
