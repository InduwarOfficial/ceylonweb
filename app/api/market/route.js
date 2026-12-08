import { NextResponse } from 'next/server';

export const revalidate = 60;
export const dynamic = 'force-dynamic';

/* ------------------------------------------------------------------
   Live market tape data.

   • FX      → api.frankfurter.dev (ECB reference rates, no key needed)
   • Crypto  → api.coingecko.com  (public endpoint, no key needed)

   Both are fetched server-side so the browser never hits a third party.
   If a provider is slow or blocked we fall back to the last known values
   below, so the tape always renders something sensible.
   ------------------------------------------------------------------ */

const FX = [
  { symbol: 'EURUSD', label: 'EUR/USD', base: 'EUR', quote: 'USD', dec: 5, flags: ['eu', 'us'], fallback: 1.0865, fallbackChange: 0.14 },
  { symbol: 'GBPUSD', label: 'GBP/USD', base: 'GBP', quote: 'USD', dec: 5, flags: ['gb', 'us'], fallback: 1.2985, fallbackChange: -0.09 },
  { symbol: 'USDJPY', label: 'USD/JPY', base: 'USD', quote: 'JPY', dec: 3, flags: ['us', 'jp'], fallback: 160.43, fallbackChange: 0.12 },
  { symbol: 'AUDUSD', label: 'AUD/USD', base: 'AUD', quote: 'USD', dec: 5, flags: ['au', 'us'], fallback: 0.6592, fallbackChange: 0.21 },
  { symbol: 'USDCAD', label: 'USD/CAD', base: 'USD', quote: 'CAD', dec: 5, flags: ['us', 'ca'], fallback: 1.4217, fallbackChange: -0.05 },
  { symbol: 'USDCHF', label: 'USD/CHF', base: 'USD', quote: 'CHF', dec: 5, flags: ['us', 'ch'], fallback: 0.8522, fallbackChange: 0.03 },
  { symbol: 'NZDUSD', label: 'NZD/USD', base: 'NZD', quote: 'USD', dec: 5, flags: ['nz', 'us'], fallback: 0.5401, fallbackChange: -0.17 }
];

/* Gold spot — api.gold-api.com gives the XAU/USD price without a key.
   It has no 24h change, so the PAXG token (1 PAXG ≈ 1 oz of gold) from
   CoinGecko supplies the daily move. */
const METALS = [
  {
    symbol: 'XAUUSD',
    label: 'XAU/USD',
    icon: 'xau',
    dec: 2,
    fallback: 3777.72,
    fallbackChange: 0.44
  }
];

const CRYPTO = [
  { symbol: 'BTCUSDT', label: 'BTC/USDT', id: 'bitcoin', icon: 'btc', dec: 2, fallback: 47374.0, fallbackChange: -0.86 },
  { symbol: 'ETHUSDT', label: 'ETH/USDT', id: 'ethereum', icon: 'eth', dec: 2, fallback: 1448.17, fallbackChange: -2.88 },
  { symbol: 'BNBUSDT', label: 'BNB/USDT', id: 'binancecoin', icon: 'bnb', dec: 2, fallback: 450.78, fallbackChange: -3.03 },
  { symbol: 'SOLUSDT', label: 'SOL/USDT', id: 'solana', icon: 'sol', dec: 3, fallback: 59.79, fallbackChange: -3.71 },
  { symbol: 'XRPUSDT', label: 'XRP/USDT', id: 'ripple', icon: 'xrp', dec: 4, fallback: 0.7922, fallbackChange: 1.04 },
  { symbol: 'ADAUSDT', label: 'ADA/USDT', id: 'cardano', icon: 'ada', dec: 4, fallback: 0.1292, fallbackChange: -1.42 }
];

const num = (v) => (typeof v === 'number' && Number.isFinite(v) ? v : null);

async function getJson(url) {
  const res = await fetch(url, {
    next: { revalidate: 60 },
    headers: { accept: 'application/json' },
    signal: AbortSignal.timeout(6000)
  });
  if (!res.ok) throw new Error(`${res.status} ${url}`);
  return res.json();
}

/* ---------------- crypto ---------------- */
async function cryptoRows() {
  const ids = CRYPTO.map((c) => c.id).join(',');
  const data = await getJson(
    `https://api.coingecko.com/api/v3/simple/price?ids=${ids}&vs_currencies=usd&include_24hr_change=true`
  );

  return CRYPTO.map((c) => {
    const row = data[c.id] || {};
    const price = num(row.usd);
    const change = num(row.usd_24h_change);
    return {
      kind: 'crypto',
      symbol: c.symbol,
      label: c.label,
      icon: `/media/market/${c.icon}.png`,
      price: price ?? c.fallback,
      change: change ?? c.fallbackChange,
      digits: c.dec,
      live: price !== null
    };
  });
}

/* ---------------- metals ---------------- */
async function metalRows() {
  const [spot, reference] = await Promise.allSettled([
    getJson('https://api.gold-api.com/price/XAU'),
    getJson(
      'https://api.coingecko.com/api/v3/simple/price?ids=pax-gold&vs_currencies=usd&include_24hr_change=true'
    )
  ]);

  const price = spot.status === 'fulfilled' ? num(spot.value?.price) : null;
  const change =
    reference.status === 'fulfilled' ? num(reference.value?.['pax-gold']?.usd_24h_change) : null;

  return METALS.map((m) => ({
    kind: 'metal',
    symbol: m.symbol,
    label: m.label,
    icon: `/media/market/${m.icon}.png`,
    price: price ?? m.fallback,
    change: change ?? m.fallbackChange,
    digits: m.dec,
    live: price !== null
  }));
}

/* ---------------- fx ---------------- */
async function fxRows() {
  const symbols = [...new Set(FX.flatMap((f) => [f.base, f.quote]))].filter((s) => s !== 'USD').join(',');

  const [today, prev] = await Promise.all([
    getJson(`https://api.frankfurter.dev/v1/latest?base=USD&symbols=${symbols}`),
    getJson(`https://api.frankfurter.dev/v1/${businessDaysAgo(1)}?base=USD&symbols=${symbols}`).catch(() => null)
  ]);

  const perUsd = (rates, code) => {
    if (code === 'USD') return 1;
    const v = num(rates?.[code]);
    return v && v > 0 ? v : null;
  };

  return FX.map((f) => {
    const t = perUsd(today?.rates, f.quote) !== null && perUsd(today?.rates, f.base)
      ? perUsd(today.rates, f.quote) / perUsd(today.rates, f.base)
      : null;
    let change = null;
    if (t !== null && prev?.rates) {
      const q = perUsd(prev.rates, f.quote);
      const b = perUsd(prev.rates, f.base);
      if (q && b) change = ((t / (q / b)) - 1) * 100;
    }
    return {
      kind: 'fx',
      symbol: f.symbol,
      label: f.label,
      flags: f.flags,
      price: t ?? f.fallback,
      change: change !== null && Number.isFinite(change) ? change : f.fallbackChange,
      digits: f.dec,
      live: t !== null
    };
  });
}

function businessDaysAgo(days) {
  const d = new Date();
  let moved = 0;
  while (moved < days) {
    d.setUTCDate(d.getUTCDate() - 1);
    const wd = d.getUTCDay();
    if (wd !== 0 && wd !== 6) moved += 1;
  }
  return d.toISOString().slice(0, 10);
}

const staticRows = () => [
  ...METALS.map((m) => ({
    kind: 'metal', symbol: m.symbol, label: m.label, icon: `/media/market/${m.icon}.png`,
    price: m.fallback, change: m.fallbackChange, digits: m.dec, live: false
  })),
  ...CRYPTO.map((c) => ({
    kind: 'crypto', symbol: c.symbol, label: c.label, icon: `/media/market/${c.icon}.png`,
    price: c.fallback, change: c.fallbackChange, digits: c.dec, live: false
  })),
  ...FX.map((f) => ({
    kind: 'fx', symbol: f.symbol, label: f.label, flags: f.flags,
    price: f.fallback, change: f.fallbackChange, digits: f.dec, live: false
  }))
];

export async function GET() {
  const [metals, crypto, fx] = await Promise.allSettled([metalRows(), cryptoRows(), fxRows()]);
  const rows = [
    ...(metals.status === 'fulfilled' ? metals.value : []),
    ...(crypto.status === 'fulfilled' ? crypto.value : []),
    ...(fx.status === 'fulfilled' ? fx.value : [])
  ];
  const items = rows.length >= 4 ? rows : staticRows();

  return NextResponse.json(
    {
      items,
      live: items.filter((i) => i.live).length,
      updated: new Date().toISOString()
    },
    { headers: { 'cache-control': 'public, s-maxage=60, stale-while-revalidate=120' } }
  );
}
