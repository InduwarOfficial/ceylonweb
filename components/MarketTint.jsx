'use client';
import { useEffect } from 'react';
import { usePathname } from 'next/navigation';

// Paints the market settings onto the document so every section can read them
// without each component fetching on its own.
//   --market-alpha : how strongly the candlestick backdrop shows
//   --market-speed : how fast it drifts
//   --tape-speed   : how fast the live market tape crawls
//   --site-bg-1..4 : the four site background colours (Admin → Appearance)
//   --site-bg-strength : how strongly they show on the page
export default function MarketTint() {
  const pathname = usePathname();
  useEffect(() => {
    let alive = true;
    fetch('/api/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!alive) return;
        const raw = Number(d?.settings?.market_bg_intensity);
        const value = Number.isFinite(raw) ? Math.min(100, Math.max(0, raw)) : 30;
        const root = document.documentElement;
        root.style.setProperty('--market-alpha', String((value / 100) * 0.34));
        root.style.setProperty('--market-speed', `${Math.max(14, 62 - value * 0.42)}s`);
        root.style.setProperty('--tape-speed', `${Math.max(26, 104 - value * 0.78)}s`);
        root.dataset.market = value > 0 ? 'on' : 'off';

        /* candle chart behind the sections: size + pace */
        const rawSize = Number(d?.settings?.market_candle_size);
        const candleSize = Number.isFinite(rawSize) ? Math.min(200, Math.max(40, rawSize)) : 100;
        root.style.setProperty('--candle-scale', String(candleSize / 100));
        const rawPace = Number(d?.settings?.market_candle_speed);
        const candlePace = Number.isFinite(rawPace) ? Math.min(100, Math.max(0, rawPace)) : 50;
        // 0 = slow (2.4x longer), 50 = default, 100 = fast (0.4x)
        root.style.setProperty('--candle-pace', String(2.4 - (candlePace / 100) * 2));
        root.dataset.candles = candlePace >= 0 && value > 0 ? 'on' : 'off';

        /* ---- background wash ---- */
        // The home page may carry its own colours (Admin → Appearance → Home page
        // background colour). Every other page keeps the site-wide ones.
        const toList = (raw) =>
          (Array.isArray(raw) ? raw : String(raw || '').split(','))
            .map((c) => String(c || '').trim())
            .filter((c) => /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(c))
            .slice(0, 4);

        const siteList = toList(d?.settings?.bg_colors);
        const homeList = toList(d?.settings?.home_bg_colors);
        const isHome = pathname === '/';
        const useHome = isHome && homeList.length > 0;

        const list = useHome ? homeList : siteList;
        // A very dark pick multiplied over a pale section turns into grey sludge,
        // so the veil gradients use a lightened copy of every colour.
        const lighten = (hex, f) => {
          const raw = String(hex).replace('#', '');
          const full =
            raw.length === 3
              ? raw.split('').map((c) => c + c).join('')
              : raw.padEnd(6, '0').slice(0, 6);
          const n = parseInt(full, 16);
          if (!Number.isFinite(n)) return hex;
          const mix = (c) => Math.round(c + (255 - c) * f).toString(16).padStart(2, '0');
          return `#${mix((n >> 16) & 255)}${mix((n >> 8) & 255)}${mix(n & 255)}`;
        };

        // Lift every colour until it is light enough to veil a pale section.
        // A near-black pick would otherwise multiply the page into grey mud.
        const liftForVeil = (hex, target = 0.92) => {
          const raw = String(hex).replace('#', '');
          const full =
            raw.length === 3
              ? raw.split('').map((c) => c + c).join('')
              : raw.padEnd(6, '0').slice(0, 6);
          const n = parseInt(full, 16);
          if (!Number.isFinite(n)) return hex;
          const r = (n >> 16) & 255;
          const g = (n >> 8) & 255;
          const b = n & 255;
          const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
          const f = lum >= target ? 0 : (target - lum) / (1 - lum);
          return lighten(hex, f);
        };
        const colours = list.length ? list : ['#cfe0ff', '#e7d9ff', '#cdf2e6', '#ffdfeb'];
        colours.forEach((c, i) => root.style.setProperty(`--site-bg-${i + 1}`, c));
        // any slot the admin left empty reuses the previous colour so the wash stays even
        for (let i = colours.length; i < 4; i += 1) {
          root.style.setProperty(`--site-bg-${i + 1}`, colours[i % colours.length]);
        }
        for (let i = 0; i < 4; i += 1) {
          root.style.setProperty(`--site-bg-soft-${i + 1}`, liftForVeil(colours[i % colours.length]));
        }

        // Is the home palette dark? If every pick is near-black the wash would
        // just lift to white, so the home page switches to a dark theme instead.
        const lumOf = (hex) => {
          const raw = String(hex).replace('#', '');
          const full =
            raw.length === 3
              ? raw.split('').map((c) => c + c).join('')
              : raw.padEnd(6, '0').slice(0, 6);
          const n = parseInt(full, 16);
          if (!Number.isFinite(n)) return 0.8;
          return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
        };
        const avgLum = useHome ? colours.reduce((a, c) => a + lumOf(c), 0) / colours.length : 1;
        const darkHome = useHome && avgLum < 0.42;
        root.dataset.homedark = darkHome ? 'on' : 'off';

        // The hero aurora rings follow the home colours too, so the top of the
        // page does not stay lilac while the sections below turn pink.
        const auroraHex = (i) =>
          darkHome ? colours[i % colours.length] : liftForVeil(colours[i % colours.length], 0.84);
        const toRgb = (hex) => {
          const raw = String(hex).replace('#', '');
          const full =
            raw.length === 3
              ? raw.split('').map((c) => c + c).join('')
              : raw.padEnd(6, '0').slice(0, 6);
          const n = parseInt(full, 16);
          if (!Number.isFinite(n)) return null;
          return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
        };
        if (useHome) {
          for (let i = 0; i < 4; i += 1) {
            const rgb = toRgb(auroraHex(i));
            if (rgb) root.style.setProperty(`--aurora-${i + 1}`, rgb);
          }
          for (let i = 0; i < 4; i += 1) {
            const rgb = toRgb(colours[i % colours.length]);
            if (rgb) root.style.setProperty(`--home-glow-${i + 1}`, rgb);
          }
        } else {
          for (let i = 1; i <= 4; i += 1) root.style.removeProperty(`--aurora-${i}`);
        }

        const brightSrc = useHome
          ? d?.settings?.home_bg_brightness
          : d?.settings?.bg_brightness;
        const rawBright = Number(brightSrc);
        const bright = Number.isFinite(rawBright) ? Math.min(100, Math.max(0, rawBright)) : 45;
        root.style.setProperty('--site-bg-strength', String((bright / 100) * 0.8));
        root.dataset.sitebg = bright > 0 ? 'on' : 'off';
        root.dataset.homebg = useHome ? 'on' : 'off';
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [pathname]);

  return null;
}
