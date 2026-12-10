'use client';

import { useCallback, useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import Reveal from './Reveal';
import SectionBar from './SectionBar';

/*
  ROUND 61 — the PNL board.

  One card per trading day: the date, the pips it made and the money it made on
  a 0.01 lot — plus the screenshots behind it.

  Visitors see the numbers, but every screenshot is a soft blurred block with a
  lock on it, and tapping one opens the sign-in window instead of the picture.
  The real files are served by /api/pnl/image, which refuses anyone without a
  session, so the blur is only the polite half of the lock.
*/

const SHORT_DATE = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

function niceDate(value) {
  if (!value) return '—';
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return SHORT_DATE.format(date).replace(/ /g, ' ');
}

const SHORT_DATE_UP = new Intl.DateTimeFormat('en-GB', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

function dateUpper(value) {
  if (!value) return '—';
  const date = new Date(`${String(value).slice(0, 10)}T00:00:00`);
  if (Number.isNaN(date.getTime())) return String(value);
  return SHORT_DATE_UP.format(date).replace(/ /g, ' ').toUpperCase();
}

function money(value) {
  const n = Number(value) || 0;
  return n.toLocaleString('en-US', {
    minimumFractionDigits: n % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

export default function PnlSection({ onNeedsAuth, member }) {
  const [data, setData] = useState({ entries: [], locked: true, total_pips: 0, total_profit: 0 });
  const [ready, setReady] = useState(false);
  const [open, setOpen] = useState(-1);
  const [cursor, setCursor] = useState(0);

  const load = useCallback(() => {
    fetch('/api/pnl')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d) {
          setData({
            entries: d.entries || [],
            locked: !!d.locked,
            total_pips: d.total_pips || 0,
            total_profit: d.total_profit || 0,
          });
        }
      })
      .catch(() => {})
      .finally(() => setReady(true));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // a member signs in on this page — the pictures must appear without a reload
  useEffect(() => {
    if (member) load();
  }, [member, load]);

  const entries = data.entries || [];
  const locked = data.locked || !member;

  const close = useCallback(() => setOpen(-1), []);

  const step = useCallback(
    (dir) => {
      setOpen((index) => {
        if (index < 0) return index;
        const entry = entries[index];
        const count = entry?.image_ids?.length || 0;
        if (!count) return index;
        setCursor((c) => (c + dir + count) % count);
        return index;
      });
    },
    [entries]
  );

  useEffect(() => {
    if (open < 0) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, close, step]);

  function openEntry(index) {
    if (locked) {
      onNeedsAuth?.('signin');
      return;
    }
    setCursor(0);
    setOpen(index);
  }

  const active = open >= 0 ? entries[open] : null;
  const activeImages = active?.image_ids || [];

  return (
    <section className="section section-dark pnl-section" id="pnl">
      <div className="pnl-glow" aria-hidden="true" />

      <div className="container">
        <Reveal>
          <SectionBar label="PNL" meta="Real results, screenshot proof" />
        </Reveal>

        {ready && entries.length > 0 && (
          <Reveal>
            <div className="pnl-totals">
              <div className="pnl-total">
                <small>Results posted</small>
                <b>{String(data.entries.length).padStart(2, '0')}</b>
              </div>
              <div className="pnl-total">
                <small>Pips in total</small>
                <b className="is-gold">
                  {data.total_pips > 0 ? '+' : ''}
                  {money(data.total_pips)}
                </b>
              </div>
              <div className="pnl-total">
                <small>Profit · 0.01 lot</small>
                <b className="is-green">
                  {data.total_profit > 0 ? '+' : ''}${money(Math.abs(data.total_profit))}
                </b>
              </div>
            </div>
          </Reveal>
        )}

        {!ready ? (
          <div className="pnl-skeleton" aria-hidden="true">
            {[0, 1, 2].map((i) => (
              <span key={i} style={{ animationDelay: `${i * 90}ms` }} />
            ))}
          </div>
        ) : entries.length === 0 ? (
          <div className="pnl-empty">
            <b>The first results are on the way.</b>
            <p>They appear here the moment our team posts a closed batch.</p>
          </div>
        ) : (
          <div className="pnl-grid">
            {entries.map((entry, i) => {
              const count = entry.image_count || 0;
              return (
                <button
                  key={entry.id}
                  type="button"
                  className={`pnl-card${locked ? ' is-locked' : ''}`}
                  style={{ animationDelay: `${Math.min(i, 8) * 70}ms` }}
                  onClick={() => openEntry(i)}
                  aria-label={
                    locked
                      ? `Sign in to view the ${niceDate(entry.trade_date)} result`
                      : `Open the ${niceDate(entry.trade_date)} result`
                  }
                >
                  <span className="pnl-card-top">
                    <span className="pnl-date">{dateUpper(entry.trade_date)}</span>
                    <span className={`pnl-pips${entry.pips < 0 ? ' is-down' : ''}`}>
                      <b>{entry.pips > 0 ? '+' : entry.pips < 0 ? '−' : ''}{money(Math.abs(entry.pips))}</b>
                      <em>pips</em>
                    </span>
                  </span>

                  <span className="pnl-money">
                    <small>Profit · 0.01 lot</small>
                    <b className={entry.profit < 0 ? 'is-down' : ''}>
                      <span className="pnl-sign">{entry.profit < 0 ? '−' : '+'}</span>
                      <span className="pnl-amount">{money(Math.abs(entry.profit))}</span>
                      <span className="pnl-unit">usd</span>
                    </b>
                  </span>

                  <span className="pnl-shots">
                    {locked || count === 0 ? (
                      // every picture behind a card is blurred, not just the first
                      <>
                        {Array.from({ length: Math.min(count || 1, 3) }).map((_, n) => (
                          <span className="pnl-shot is-blur" aria-hidden="true" key={n}>
                            <span className={`pnl-shot-fake${n === 1 ? ' two' : ''}`} />
                          </span>
                        ))}
                        <span className="pnl-shots-lock" aria-hidden="true">
                          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                            <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
                            <path d="M8.5 10.5V8a3.5 3.5 0 1 1 7 0v2.5" />
                          </svg>
                          Sign in to view
                        </span>
                      </>
                    ) : (
                      entry.image_ids.slice(0, 3).map((id, n) => (
                        <span className="pnl-shot" key={id} style={{ animationDelay: `${n * 70}ms` }}>
                          <img src={`/api/pnl/image?id=${id}`} alt="" loading="lazy" decoding="async" />
                        </span>
                      ))
                    )}
                    {count > 3 && <span className="pnl-more">+{count - 3}</span>}
                  </span>

                  {entry.note && <span className="pnl-note">{entry.note}</span>}

                  <span className="pnl-open">
                    {locked
                      ? 'Sign in to open'
                      : `${count} screenshot${count === 1 ? '' : 's'}`}
                    <svg viewBox="0 0 16 16" aria-hidden="true">
                      <path
                        d="M3 8h9.2M8.6 4.2 12.6 8l-4 3.8"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.6"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {locked && entries.length > 0 && (
          <Reveal>
            <div className="pnl-cta">
              <span>Members see every screenshot, full size.</span>
              <button className="btn btn-primary btn-sm" onClick={() => onNeedsAuth?.('register')}>
                Register free
              </button>
              <button className="btn btn-glass btn-sm" onClick={() => onNeedsAuth?.('signin')}>
                Sign in
              </button>
            </div>
          </Reveal>
        )}
      </div>

      {active &&
        typeof document !== 'undefined' &&
        createPortal(
          <div className="pnl-viewer" role="dialog" aria-modal="true" onClick={close}>
            <div className="pnl-viewer-inner" onClick={(e) => e.stopPropagation()}>
              <div className="pnl-viewer-head">
                <div>
                  <b>{niceDate(active.trade_date)}</b>
                  <span>
                    {active.pips > 0 ? '+' : active.pips < 0 ? '−' : ''}
                    {money(Math.abs(active.pips))} pips ·{' '}
                    {active.profit > 0 ? '+' : active.profit < 0 ? '−' : ''}$
                    {money(Math.abs(active.profit))} on 0.01 lot
                  </span>
                </div>
                <button className="pnl-viewer-x" onClick={close} aria-label="Close">
                  <svg viewBox="0 0 16 16" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round">
                    <path d="M4 4l8 8M12 4l-8 8" />
                  </svg>
                </button>
              </div>

              <div className="pnl-stage">
                {activeImages.length > 1 && (
                  <button className="pnl-nav is-prev" onClick={() => step(-1)} aria-label="Previous">
                    <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M10 3.5 5.5 8l4.5 4.5" />
                    </svg>
                  </button>
                )}
                <img
                  key={activeImages[cursor] || 'none'}
                  className="pnl-stage-img"
                  src={`/api/pnl/image?id=${activeImages[cursor] || ''}`}
                  alt={`${niceDate(active.trade_date)} result`}
                />
                {activeImages.length > 1 && (
                  <button className="pnl-nav is-next" onClick={() => step(1)} aria-label="Next">
                    <svg viewBox="0 0 16 16" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M6 3.5 10.5 8 6 12.5" />
                    </svg>
                  </button>
                )}
              </div>

              <div className="pnl-viewer-foot">
                {active.note && <p>{active.note}</p>}
                <div className="pnl-dots">
                  {activeImages.map((id, n) => (
                    <button
                      key={id}
                      className={n === cursor ? 'is-on' : ''}
                      onClick={() => setCursor(n)}
                      aria-label={`Screenshot ${n + 1}`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </section>
  );
}
