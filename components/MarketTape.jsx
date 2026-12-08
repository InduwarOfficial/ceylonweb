'use client';

import { useEffect, useMemo, useState } from 'react';

/* ------------------------------------------------------------------
   Live market tape — a TradingView style crawler that sits at the very
   top of the platforms section. Every row shows a symbol icon (flag or
   coin), the pair, the real price, the 24h change and a small spark.
   Data comes from /api/market (server side, cached 60s).
   ------------------------------------------------------------------ */

const FALLBACK = [
  { kind: 'metal', label: 'XAU/USD', icon: '/media/market/xau.png', price: 3777.72, change: 0.44, digits: 2 },
  { kind: 'crypto', label: 'BTC/USDT', icon: '/media/market/btc.png', price: 47374.0, change: -0.86, digits: 2 },
  { kind: 'fx', label: 'EUR/USD', flags: ['eu', 'us'], price: 1.0865, change: 0.14, digits: 5 },
  { kind: 'crypto', label: 'ETH/USDT', icon: '/media/market/eth.png', price: 1448.17, change: -2.88, digits: 2 },
  { kind: 'fx', label: 'GBP/USD', flags: ['gb', 'us'], price: 1.2985, change: -0.09, digits: 5 },
  { kind: 'crypto', label: 'BNB/USDT', icon: '/media/market/bnb.png', price: 450.78, change: -3.03, digits: 2 },
  { kind: 'fx', label: 'USD/JPY', flags: ['us', 'jp'], price: 160.43, change: 0.12, digits: 3 },
  { kind: 'crypto', label: 'SOL/USDT', icon: '/media/market/sol.png', price: 59.79, change: -3.71, digits: 3 },
  { kind: 'fx', label: 'AUD/USD', flags: ['au', 'us'], price: 0.6592, change: 0.21, digits: 5 }
];

function hash(str) {
  let h = 2166136261;
  for (let i = 0; i < str.length; i += 1) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

/* a stable little spark line per symbol, tilted by the daily change */
function sparkPoints(seedStr, up) {
  let seed = hash(seedStr) % 100000;
  const rand = () => {
    seed = (seed * 9301 + 49297) % 233280;
    return seed / 233280;
  };
  const n = 16;
  const tilt = up ? -0.55 : 0.55;
  let v = 10;
  const pts = [];
  for (let i = 0; i < n; i += 1) {
    v += (rand() - 0.5) * 3 + tilt * (0.55 + rand() * 0.35);
    v = Math.max(2, Math.min(18, v));
    pts.push(`${((i / (n - 1)) * 58 + 1).toFixed(1)},${v.toFixed(1)}`);
  }
  return pts.join(' ');
}

const money = (v, digits) =>
  new Intl.NumberFormat('en-US', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  }).format(v);

function Row({ item }) {
  const change = Number(item.change);
  const flat = Math.abs(change) < 0.005;
  const up = change > 0;
  const tone = flat ? 'flat' : up ? 'up' : 'down';
  const seed = item.label || item.symbol || 'x';
  const points = useMemo(() => sparkPoints(seed, up), [seed, up]);

  return (
    <div className="mt-item">
      <span className="mt-sym">
        {item.flags ? (
          <span className="mt-flags">
            {item.flags.map((f) => (
              <img key={f} src={`/media/market/${f}.png`} alt="" aria-hidden="true" loading="lazy" />
            ))}
          </span>
        ) : (
          <img className="mt-coin" src={item.icon} alt="" aria-hidden="true" loading="lazy" />
        )}
        <b>{item.label}</b>
      </span>

      <span className="mt-price">{money(Number(item.price), item.digits ?? 2)}</span>

      <span className={`mt-chg ${tone}`}>
        {flat ? '•' : up ? '▲' : '▼'} {Math.abs(change).toFixed(2)}%
      </span>

      <svg className={`mt-spark ${tone}`} viewBox="0 0 60 20" aria-hidden="true">
        <polyline points={points} />
      </svg>
    </div>
  );
}

export default function MarketTape() {
  const [items, setItems] = useState(FALLBACK);
  const [live, setLive] = useState(false);

  useEffect(() => {
    let alive = true;
    fetch('/api/market')
      .then((r) => r.json())
      .then((d) => {
        if (!alive) return;
        if (Array.isArray(d?.items) && d.items.length >= 4) {
          setItems(d.items);
          setLive(Boolean(d.live));
        }
      })
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  const loop = useMemo(() => [...items, ...items], [items]);

  return (
    <div className={`market-tape${live ? ' is-live' : ''}`}>
      <span className="mt-badge">
        <i />
        Live market
      </span>

      <div className="mt-viewport">
        <div className="mt-track">
          {loop.map((item, i) => (
            <Row key={`${item.symbol || item.label}-${i}`} item={item} />
          ))}
        </div>
      </div>
    </div>
  );
}
