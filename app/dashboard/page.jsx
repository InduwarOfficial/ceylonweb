'use client';
import Logo from '../../components/Logo';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { SocialRow, SOCIALS, WhatsAppIcon, TelegramIcon } from '../../components/SocialIcons';
import SectionBar from '../../components/SectionBar';
import { profilePhoto } from '../../lib/image';
import { platformUrl } from '../../lib/platformLinks';

const PLATFORM_LINKS = [
  { name: 'Exness', url: platformUrl('Exness'), logo: '/logos/exness.png' },
  { name: 'Neex', url: platformUrl('Neex'), logo: '/logos/neex.png' },
  { name: 'Binance', url: platformUrl('Binance'), logo: '/logos/binance.png' },
  { name: 'Mexc', url: platformUrl('Mexc'), logo: '/logos/mexc.png' },
  { name: 'Weex', url: platformUrl('Weex'), logo: '/logos/weex.png' },
];

const GROUPS = [
  {
    key: 'wa1',
    kind: 'WhatsApp group',
    title: 'WhatsApp Group 01',
    handle: 'Private invite link',
    href: SOCIALS.whatsapp1,
    icon: <WhatsAppIcon />,
    primary: true,
  },
  {
    key: 'wa2',
    kind: 'WhatsApp group',
    title: 'WhatsApp Group 02',
    handle: 'Private invite link',
    href: SOCIALS.whatsapp2,
    icon: <WhatsAppIcon />,
    primary: false,
  },
  {
    key: 'tg',
    kind: 'Telegram group',
    title: 'Telegram Group',
    handle: 'Private invite link',
    href: SOCIALS.telegram,
    icon: <TelegramIcon />,
    primary: false,
  },
];

function youTubeId(url = '') {
  const m = String(url).match(/(?:youtu\.be\/|\/shorts\/|\/embed\/|[?&]v=)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : '';
}

function embedUrl(url = '') {
  const id = youTubeId(url);
  return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&autoplay=1` : '';
}

function initials(name = '') {
  return name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

// "2 m ago" / "Yesterday" / "4 Dec" — small, human timestamps for comments
function when(iso) {
  if (!iso) return '';
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';
  const mins = Math.round((Date.now() - then) / 60000);
  if (mins < 1) return 'Just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  const days = Math.round(hrs / 24);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return new Date(then).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

// 480 KB / 1.4 MB — the size chip on a PDF card
function fileSize(bytes) {
  const n = Number(bytes) || 0;
  if (!n) return 'PDF';
  if (n < 1024 * 1024) return `${Math.max(1, Math.round(n / 1024))} KB`;
  return `${(n / (1024 * 1024)).toFixed(1)} MB`;
}

export default function DashboardPage() {
  const router = useRouter();
  const [member, setMember] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoMsg, setPhotoMsg] = useState('');
  const [loading, setLoading] = useState(true);

  /* ---- lessons ---- */
  const [lessons, setLessons] = useState([]);
  const [openLesson, setOpenLesson] = useState(null);
  const [thread, setThread] = useState([]);
  const [threadBusy, setThreadBusy] = useState(false);
  const [askText, setAskText] = useState('');
  const [askBusy, setAskBusy] = useState(false);
  const [askNote, setAskNote] = useState('');
  const [replyDraft, setReplyDraft] = useState({});
  const [replyBusy, setReplyBusy] = useState(null);
  const [lessonsLit, setLessonsLit] = useState(false);

  /* ---- educational PDFs ---- */
  const [pdfs, setPdfs] = useState([]);

  useEffect(() => {
    fetch('/api/auth/me')
      .then(async (r) => {
        if (!r.ok) {
          router.push('/');
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (data?.member) setMember(data.member);
        setLoading(false);
      })
      .catch(() => setLoading(false));
  }, [router]);

  async function logout() {
    await fetch('/api/auth/logout', { method: 'POST' });
    router.push('/');
    router.refresh();
  }
  useEffect(() => {
    if (!member) return;
    fetch('/api/pdfs')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setPdfs(d?.pdfs || []))
      .catch(() => {});
    fetch('/api/lessons')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setLessons(d?.lessons || []))
      .catch(() => {});
  }, [member]);

  async function openLessonCard(lesson) {
    setOpenLesson(lesson);
    setThread([]);
    setAskNote('');
    setAskText('');
    setThreadBusy(true);
    try {
      const res = await fetch(`/api/lessons/thread?lesson=${encodeURIComponent(lesson.id)}`);
      const data = await res.json();
      if (res.ok) setThread(data.thread || []);
    } catch {
      /* a quiet fail just means no thread yet */
    } finally {
      setThreadBusy(false);
    }
  }

  async function askQuestion(e) {
    e.preventDefault();
    if (!openLesson) return;
    const text = askText.trim();
    if (text.length < 4) {
      setAskNote('Write your question first.');
      return;
    }
    setAskBusy(true);
    setAskNote('');
    try {
      const res = await fetch('/api/lessons/thread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ lesson_id: openLesson.id, body: text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAskNote(data.error || 'Could not send your question.');
        return;
      }
      setAskText('');
      setAskNote('Sent — the admin will answer right here.');
      const again = await fetch(`/api/lessons/thread?lesson=${encodeURIComponent(openLesson.id)}`);
      const next = await again.json();
      if (again.ok) setThread(next.thread || []);
    } catch {
      setAskNote('Could not send your question.');
    } finally {
      setAskBusy(false);
    }
  }

  // a member adds a comment to their own thread — a real conversation
  async function sendFollowUp(questionId) {
    if (!openLesson) return;
    const text = (replyDraft[questionId] || '').trim();
    if (text.length < 2) return;
    setReplyBusy(questionId);
    setAskNote('');
    try {
      const res = await fetch('/api/lessons/thread', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          lesson_id: openLesson.id,
          question_id: questionId,
          body: text,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setAskNote(data.error || 'Could not send your reply.');
        return;
      }
      setReplyDraft((d) => ({ ...d, [questionId]: '' }));
      const again = await fetch(`/api/lessons/thread?lesson=${encodeURIComponent(openLesson.id)}`);
      const next = await again.json();
      if (again.ok) setThread(next.thread || []);
    } catch {
      setAskNote('Could not send your reply.');
    } finally {
      setReplyBusy(null);
    }
  }

  function jumpToPdfs() {
    const el = document.getElementById('pdfs');
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setLessonsLit(false);
  }

  function jumpToLessons() {
    const el = document.getElementById('lessons');
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setLessonsLit(true);
    setTimeout(() => setLessonsLit(false), 2200);
  }

  async function changePhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoBusy(true);
    setPhotoMsg('');
    try {
      const avatar = await profilePhoto(file, 256);
      const res = await fetch('/api/member/avatar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ avatar }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save your picture.');
      setMember({ ...(member || {}), avatar: data.avatar });
      setPhotoMsg('Profile picture updated.');
    } catch (err) {
      setPhotoMsg(err.message);
    } finally {
      setPhotoBusy(false);
      e.target.value = '';
    }
  }



  if (loading) {
    return (
      <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div className="spinner" style={{ width: 34, height: 34, borderWidth: 3 }} />
          <p style={{ color: 'var(--ink-4)', marginTop: 16, fontSize: 13 }}>Loading</p>
        </div>
      </div>
    );
  }

  if (!member) return null;

  const approved = member.approval_status === 'approved';

  return (
    <div className="dashboard-wrap">
      {/* ---------- glass member bar ---------- */}
      <div className="dash-bar-shell">
        <div className="container">
          <header className="dash-bar">
            <Link href="/" className="logo">
              <Logo size="admin" />
              <span>CeylonTraders</span>
            </Link>

            <div className="dash-bar-right">
              <Link href="/analysis" className="btn-signout dash-ghost">
                <span>Analysis</span>
              </Link>
              <button
                type="button"
                className="btn-signout dash-ghost dash-ghost-lessons"
                onClick={jumpToLessons}
              >
                <span>Lessons</span>
                {lessons.length > 0 && <i className="dash-ghost-count">{lessons.length}</i>}
              </button>
              {pdfs.length > 0 && (
                <button
                  type="button"
                  className="btn-signout dash-ghost dash-ghost-pdfs"
                  onClick={jumpToPdfs}
                >
                  <span>PDFs</span>
                  <i className="dash-ghost-count">{pdfs.length}</i>
                </button>
              )}
              <Link href="/" className="btn-signout dash-ghost">
                <span>View site</span>
              </Link>
              <span className="dash-who">
                <span className="dash-who-avatar">
                  {member.avatar ? (
                    <img src={member.avatar} alt="" />
                  ) : (
                    initials(member.name)
                  )}
                </span>
                <span className="dash-who-text">
                  <small>Signed in</small>
                  <b>{member.name}</b>
                </span>
              </span>

              <button className="btn-signout" onClick={logout}>
                <span>Sign out</span>
                <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true">
                  <path
                    d="M6.5 3.5H4.2a1 1 0 0 0-1 1v7a1 1 0 0 0 1 1h2.3M10.2 5.2 13 8l-2.8 2.8M12.6 8H6.4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </button>
            </div>
          </header>
        </div>
      </div>

      <div className="container dash-body">
        {/* ---------- welcome hero ---------- */}
        <section className="dash-hero">
          <div className="dash-hero-aurora" aria-hidden="true" />

          <div className="dash-hero-top">
            <span className={`dash-avatar${photoBusy ? ' is-busy' : ''}`}>
              {member.avatar ? <img src={member.avatar} alt="Your profile picture" /> : initials(member.name)}
              <label className="dash-avatar-edit" htmlFor="dash-photo-input" title="Change picture">
                {photoBusy ? (
                  <span className="spinner" />
                ) : (
                  <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                    <path
                      d="M4 8.5h2.2l1.3-2h9l1.3 2H20a1 1 0 0 1 1 1V19a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9.5a1 1 0 0 1 1-1Zm8 8.5a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"
                      fill="currentColor"
                    />
                  </svg>
                )}
                <input
                  id="dash-photo-input"
                  type="file"
                  accept="image/png,image/jpeg,image/webp"
                  onChange={changePhoto}
                />
              </label>
            </span>

            <div className="dash-hero-text">
              <span className="dash-eyebrow">Member dashboard</span>
              <h1>
                Welcome, <span>{member.name}</span>
              </h1>
              {photoMsg && <p className="dash-photo-msg">{photoMsg}</p>}
              <div className="dash-badges">
                <span className="tag-soft">
                  {member.member_type === 'new' ? 'New member' : 'Existing member'}
                </span>
                <span className={`tag-status ${approved ? 'is-ok' : 'is-wait'}`}>
                  <i />
                  {approved ? 'Verified' : 'Pending approval'}
                </span>
              </div>
            </div>
          </div>

          <div className="dash-meta">
            <div className="dash-meta-item">
              <small>Email</small>
              <b>{member.email}</b>
            </div>
            <div className="dash-meta-item">
              <small>Phone</small>
              <b>{member.phone}</b>
            </div>
            <div className="dash-meta-item">
              <small>City</small>
              <b className="cap">{member.city}</b>
            </div>
            <div className="dash-meta-item">
              <small>Birthday</small>
              <b>{member.birthday}</b>
            </div>
            {member.platform && (
              <div className="dash-meta-item">
                <small>Platform</small>
                <b className="dash-platform">
                  <img
                    src={`/logos/${member.platform.toLowerCase()}.png`}
                    alt=""
                    onError={(e) => {
                      e.currentTarget.style.display = 'none';
                    }}
                  />
                  {member.platform}
                </b>
              </div>
            )}
            {member.platform_id && (
              <div className="dash-meta-item">
                <small>Platform ID</small>
                <b className="dash-mono">{member.platform_id}</b>
              </div>
            )}
          </div>
        </section>

        {/* ---------- groups ---------- */}
        <section className="dash-section">
          <SectionBar label="Groups" meta="WhatsApp × 2 · Telegram × 1" />
          <h2 className="dash-h2">Join the group.</h2>
          <p className="dash-sub">
            Daily signals, direct support and a community that trades seriously. Pick any channel
            below — you can join both WhatsApp groups and Telegram.
          </p>

          <div className="join-grid">
            {GROUPS.map((g) => (
              <a
                key={g.key}
                className={`join-tile${g.primary ? ' is-primary' : ''}`}
                href={g.href}
                target="_blank"
                rel="noreferrer noopener"
              >
                <span className="join-icon">{g.icon}</span>
                <span className="join-body">
                  <small>{g.kind}</small>
                  <b>{g.title}</b>
                  <em>{g.handle}</em>
                </span>
                <span className="join-arrow" aria-hidden="true">
                  <svg width="14" height="14" viewBox="0 0 16 16">
                    <path
                      d="M5 11 11 5M6.4 5H11v4.6"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </a>
            ))}
          </div>

          <div className="join-social">
            <span>Also find us on</span>
            <SocialRow />
          </div>
        </section>

        {/* ---------- lessons ---------- */}
        <section
          id="lessons"
          className={`dash-section lessons-section${lessonsLit ? ' is-lit' : ''}`}
        >
          <SectionBar label="Lessons" meta={`${lessons.length} video${lessons.length === 1 ? '' : 's'}`} />
          <h2 className="dash-h2">Learn with us.</h2>
          <p className="dash-sub">
            Short video lessons from our team. Tap a card to watch it, then ask anything about it —
            your question goes straight to the admin and the answer appears under the video.
          </p>

          {lessons.length === 0 ? (
            <div className="lessons-empty">
              <span className="lessons-empty-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
                  <path d="M4 6.5A2.5 2.5 0 0 1 6.5 4H20v14H6.5A2.5 2.5 0 0 0 4 20.5V6.5Z" />
                  <path d="M10 8.8l5 3.2-5 3.2V8.8Z" />
                </svg>
              </span>
              <b>Lessons are on the way.</b>
              <p>The first videos are being recorded — they will appear here.</p>
            </div>
          ) : (
            <div className="lesson-grid">
              {lessons.map((lesson, i) => (
                <button
                  key={lesson.id}
                  type="button"
                  className="lesson-card"
                  style={{ animationDelay: `${i * 60}ms` }}
                  onClick={() => openLessonCard(lesson)}
                >
                  <span className="lesson-thumb">
                    {lesson.thumbnail ? (
                      <img src={lesson.thumbnail} alt="" loading="lazy" />
                    ) : (
                      <i className="lesson-thumb-empty" aria-hidden="true" />
                    )}
                    <span className="lesson-play" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor">
                        <path d="M8 5.5v13l11-6.5-11-6.5Z" />
                      </svg>
                    </span>
                  </span>
                  <span className="lesson-meta">
                    <b>{lesson.title}</b>
                    {lesson.summary && <em>{lesson.summary}</em>}
                    <span className="lesson-watch">Watch lesson</span>
                  </span>
                </button>
              ))}
            </div>
          )}
        </section>

        {/* ---------- educational pdfs ---------- */}
        <section id="pdfs" className="dash-section pdfs-section">
          <SectionBar
            label="Educational PDFs"
            meta={`${pdfs.length} file${pdfs.length === 1 ? '' : 's'}`}
          />
          <h2 className="dash-h2">Read it. Keep it.</h2>
          <p className="dash-sub">
            Guides our team put together — open one here in the site, or download it and keep it
            next to your charts.
          </p>

          {pdfs.length === 0 ? (
            <div className="pdfs-empty">
              <span className="pdfs-empty-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" strokeLinecap="round">
                  <path d="M7 3h7l4 4v14H7V3Z" />
                  <path d="M14 3v4h4M9.6 12.6h4.8M9.6 15.8h3.2" />
                </svg>
              </span>
              <b>No PDFs yet.</b>
              <p>New handouts will land here — check back soon.</p>
            </div>
          ) : (
            <div className="pdf-grid">
              {pdfs.map((pdf, i) => (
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
                      <b>{pdf.title}</b>
                      {pdf.description && <em>{pdf.description}</em>}
                      <span className="pdf-card-meta">
                        <i>PDF</i>
                        {fileSize(pdf.size_bytes)}
                      </span>
                    </div>
                  </div>

                  <div className="pdf-card-actions">
                    <a
                      className="btn btn-primary btn-sm"
                      href={`/api/pdfs/file?id=${encodeURIComponent(pdf.id)}&download=1`}
                      download={pdf.file_name || `${pdf.title}.pdf`}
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
                    >
                      Read
                    </a>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        {/* ---------- feedback ---------- */}
        {member.member_type === 'existing' && (
          <section className="dash-card">
            <div className="dash-card-row">
              <div>
                <h3>Share your experience</h3>
                <p>
                  As an existing member you can post feedback on the homepage. It helps other
                  traders decide.
                </p>
              </div>
              <Link className="btn btn-primary btn-sm" href="/#feedback">
                Write feedback
              </Link>
            </div>
          </section>
        )}

        {/* ---------- platforms ---------- */}
        <section className="dash-card">
          <div className="dash-card-row">
            <div>
              <h3>Your platforms</h3>
              <p>Open any of the platforms we support.</p>
            </div>
          </div>

          <div className="dash-plat-grid">
            {PLATFORM_LINKS.map((p) => (
              <a
                key={p.name}
                className="dash-plat"
                href={p.url}
                target="_blank"
                rel="noreferrer noopener"
              >
                <span className="dash-plat-logo">
                  <img src={p.logo} alt="" />
                </span>
                {p.name}
              </a>
            ))}
          </div>
        </section>
      </div>

      {openLesson && (
        <div className="modal-overlay lesson-overlay" role="dialog" aria-modal="true">
          <div className="lesson-sheet">
            <header className="lesson-sheet-head">
              <div>
                <span className="lesson-sheet-eyebrow">Lesson</span>
                <b>{openLesson.title}</b>
                {openLesson.summary && <em>{openLesson.summary}</em>}
              </div>
              <button
                type="button"
                className="lesson-close"
                aria-label="Close lesson"
                onClick={() => setOpenLesson(null)}
              >
                ✕
              </button>
            </header>

            <div className="lesson-frame">
              {youTubeId(openLesson.youtube_url) ? (
                <iframe
                  src={embedUrl(openLesson.youtube_url)}
                  title={openLesson.title}
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                  loading="lazy"
                />
              ) : (
                <div className="lesson-frame-empty">This lesson has no video link yet.</div>
              )}
            </div>

            <div className="lesson-links">
              <a
                className="btn btn-glass btn-sm"
                href={openLesson.youtube_url}
                target="_blank"
                rel="noreferrer noopener"
              >
                Open on YouTube
              </a>
            </div>

            <div className="lesson-qa">
              <div className="form-section">
                <span>Ask a question about this lesson</span>
              </div>

              <form className="lesson-ask" onSubmit={askQuestion}>
                <textarea
                  rows={3}
                  value={askText}
                  onChange={(e) => setAskText(e.target.value)}
                  placeholder="What would you like to understand better?"
                />
                <div className="lesson-ask-foot">
                  <button className="btn btn-primary btn-sm" disabled={askBusy}>
                    {askBusy ? <span className="spinner" /> : 'Send question'}
                  </button>
                  {askNote && <span className="lesson-ask-note">{askNote}</span>}
                </div>
              </form>

              {threadBusy && <p className="form-hint">Loading your questions…</p>}

              {!threadBusy && thread.length > 0 && (
                <>
                  <div className="form-section" style={{ marginTop: 22 }}>
                    <span>Your questions on this lesson</span>
                  </div>

                  <div className="lesson-thread">
                    {thread.map((q) => (
                      <article key={q.id} className="lesson-comment-card">
                        <div className="lesson-comment is-member">
                          <span className="lesson-avatar is-member">
                            {member.avatar ? (
                              <img src={member.avatar} alt="" />
                            ) : (
                              initials(member.name) || 'You'
                            )}
                          </span>
                          <div className="lesson-comment-body">
                            <div className="lesson-comment-head">
                              <b>You</b>
                              <time>{when(q.created_at)}</time>
                            </div>
                            <p>{q.body}</p>
                          </div>
                        </div>

                        {q.replies.map((r) => {
                          const mine = r.author === 'member';
                          return (
                            <div
                              key={r.id}
                              className={`lesson-comment ${mine ? 'is-member' : 'is-admin'}`}
                            >
                              <span className={`lesson-avatar ${mine ? 'is-member' : 'is-admin'}`}>
                                {mine ? initials(member.name) || 'You' : 'CT'}
                              </span>
                              <div className="lesson-comment-body">
                                <div className="lesson-comment-head">
                                  <b>{mine ? 'You' : r.author_name || 'CeylonTraders'}</b>
                                  {!mine && <i className="lesson-badge">Team</i>}
                                  <time>{when(r.created_at)}</time>
                                </div>
                                <p>{r.body}</p>
                              </div>
                            </div>
                          );
                        })}

                        {q.replies.length === 0 && (
                          <span className="lesson-pending">Waiting for the team to answer…</span>
                        )}

                        <form
                          className="lesson-followup"
                          onSubmit={(e) => {
                            e.preventDefault();
                            sendFollowUp(q.id);
                          }}
                        >
                          <input
                            value={replyDraft[q.id] || ''}
                            onChange={(e) =>
                              setReplyDraft((d) => ({ ...d, [q.id]: e.target.value }))
                            }
                            placeholder="Reply on this thread…"
                            maxLength={1200}
                            aria-label="Reply on this question"
                          />
                          <button
                            className="btn btn-glass btn-sm"
                            disabled={replyBusy === q.id || !(replyDraft[q.id] || '').trim()}
                          >
                            {replyBusy === q.id ? <span className="spinner" /> : 'Reply'}
                          </button>
                        </form>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
