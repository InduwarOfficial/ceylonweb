'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import EmailGateCard from '../../components/EmailGateCard';
import Footer from '../../components/Footer';
import AuthModal from '../../components/AuthModal';
import LiveChat from '../../components/LiveChat';
import SectionBar from '../../components/SectionBar';

function fileSize(bytes) {
  const n = Number(bytes) || 0;
  if (!n) return 'PDF';
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export default function PdfLibraryPage() {
  const [member, setMember] = useState(null);
  const [checking, setChecking] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('signin');
  const [pdfs, setPdfs] = useState([]);
  // ROUND 60 — set when the API says the email is not confirmed yet
  const [gate, setGate] = useState({ locked: false, email: '' });
  const [query, setQuery] = useState('');

  function openAuth(mode) {
    setAuthMode(mode || 'signin');
    setAuthOpen(true);
  }

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setMember(d?.member || null))
      .catch(() => setMember(null))
      .finally(() => setChecking(false));
  }, []);

  const loadPdfs = useCallback(() => {
    if (!member) return Promise.resolve();
    return fetch('/api/pdfs')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        setPdfs(d?.pdfs || []);
        setGate({ locked: !!d?.locked, email: d?.email || member?.email || '' });
      })
      .catch(() => {});
  }, [member]);

  useEffect(() => {
    loadPdfs();
  }, [loadPdfs]);

  // Opening a PDF clears its "new" dot — and it stays cleared until the admin
  // uploads something newer.
  function markSeen(pdf) {
    if (!pdf?.is_new) return;
    setPdfs((list) => list.map((p) => (p.id === pdf.id ? { ...p, is_new: false } : p)));
    fetch('/api/pdfs/seen', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: pdf.id }),
    }).catch(() => {});
  }

  const shown = pdfs.filter((p) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return `${p.title} ${p.description || ''}`.toLowerCase().includes(q);
  });

  return (
    <>
      <Navbar onRegister={() => openAuth('register')} onSignIn={() => openAuth('signin')} />

      <section className="an-hero pdfs-hero">
        <div className="aurora aurora-b" aria-hidden="true" />
        <div className="container">
          <SectionBar
            label="PDF Library"
            meta={
              gate.locked
                ? 'Confirm your email · members only'
                : `${pdfs.length} file${pdfs.length === 1 ? '' : 's'} · members only`
            }
          />
          <h1>
            Read it.
            <span className="accent"> Keep it.</span>
          </h1>
          <p className="an-hero-sub">
            Handouts, cheat sheets and one-page plans from our team. Open one right here in the
            site — and when the download button is on, keep a copy next to your charts.
          </p>

          <div className="an-hero-cta">
            {member ? (
              <>
                <input
                  className="pdf-search"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Search the library…"
                  aria-label="Search the PDF library"
                />
                <Link href="/dashboard" className="btn btn-glass">
                  Back to dashboard
                </Link>
              </>
            ) : (
              <>
                <button className="btn btn-primary" onClick={() => openAuth('signin')}>
                  Sign in to read
                </button>
                <button className="btn btn-glass" onClick={() => openAuth('register')}>
                  Register
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      <div className="container an-body pdfs-body">
        {checking ? (
          <div className="les-loading">Loading the library…</div>
        ) : !member ? (
          <div className="les-lock">
            <span className="les-lock-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
                <path d="M8.5 10.5V8a3.5 3.5 0 1 1 7 0v2.5" />
              </svg>
            </span>
            <b>The PDF library is for members.</b>
            <p>Sign in to your CeylonTraders account to open every handout.</p>
            <button className="btn btn-primary btn-sm" onClick={() => openAuth('signin')}>
              Sign in
            </button>
          </div>
        ) : gate.locked ? (
          <EmailGateCard
            what="PDF library"
            email={gate.email}
            onVerified={() => loadPdfs()}
          />
        ) : shown.length === 0 ? (
          <div className="pdfs-empty">
            <span className="pdfs-empty-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
                <path d="M7 3h7l4 4v14H7V3Z" />
                <path d="M14 3v4h4M9.6 12.6h4.8M9.6 15.8h3.2" />
              </svg>
            </span>
            <b>{query ? 'Nothing matches that search.' : 'No PDFs yet.'}</b>
            <p>
              {query
                ? 'Try a different word — or clear the search to see everything.'
                : 'New handouts will land here — check back soon.'}
            </p>
          </div>
        ) : (
          <div className="pdf-grid">
            {shown.map((pdf, i) => (
              <article
                className="pdf-card"
                key={pdf.id}
                style={{ animationDelay: `${i * 70}ms` }}
              >
                <span className="pdf-card-glow" aria-hidden="true" />
                <div className="pdf-card-top">
                  <span className="pdf-card-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
                      <path d="M7 3h7l4 4v14H7V3Z" />
                      <path d="M14 3v4h4M9.6 12.6h4.8M9.6 15.8h3.2" />
                    </svg>
                  </span>
                  <div className="pdf-card-copy">
                    <b>
                      {pdf.title}
                      {pdf.is_new && <span className="pdf-new">New</span>}
                    </b>
                    {pdf.description && <em>{pdf.description}</em>}
                    <span className="pdf-card-meta">
                      <i>PDF</i>
                      {fileSize(pdf.size_bytes)}
                    </span>
                  </div>
                </div>

                <div className="pdf-card-actions">
                  {pdf.allow_download !== false ? (
                    <>
                      <a
                        className="btn btn-primary btn-sm"
                        href={`/api/pdfs/file?id=${encodeURIComponent(pdf.id)}&download=1`}
                        download={pdf.file_name || `${pdf.title}.pdf`}
                        onClick={() => markSeen(pdf)}
                      >
                        <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                          <path d="M8 2.5v7.5M4.8 7.2 8 10.4l3.2-3.2M3.2 12.6h9.6" />
                        </svg>
                        Download
                      </a>
                      <a
                        className="btn btn-glass btn-sm"
                        href={`/api/pdfs/file?id=${encodeURIComponent(pdf.id)}`}
                        target="_blank"
                        rel="noreferrer noopener"
                        onClick={() => markSeen(pdf)}
                      >
                        Read
                      </a>
                    </>
                  ) : (
                    <a
                      className="btn btn-primary btn-sm pdf-read-only"
                      href={`/api/pdfs/file?id=${encodeURIComponent(pdf.id)}`}
                      target="_blank"
                      rel="noreferrer noopener"
                      onClick={() => markSeen(pdf)}
                    >
                      <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                        <path d="M2.5 8s2.1-3.6 5.5-3.6S13.5 8 13.5 8s-2.1 3.6-5.5 3.6S2.5 8 2.5 8Z" />
                        <circle cx="8" cy="8" r="1.7" />
                      </svg>
                      Read
                    </a>
                  )}
                </div>
              </article>
            ))}
          </div>
        )}
      </div>

      <Footer />

      <AuthModal
        open={authOpen}
        initialMode={authMode}
        onClose={() => {
          setAuthOpen(false);
          fetch('/api/auth/me')
            .then((r) => (r.ok ? r.json() : null))
            .then((d) => setMember(d?.member || null))
            .catch(() => {});
        }}
      />
      <LiveChat />
    </>
  );
}
