'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import EmailGateCard from '../../components/EmailGateCard';
import Footer from '../../components/Footer';
import AuthModal from '../../components/AuthModal';
import LiveChat from '../../components/LiveChat';
import SectionBar from '../../components/SectionBar';

function youTubeId(url = '') {
  const m = String(url).match(/(?:youtu\.be\/|\/shorts\/|\/embed\/|[?&]v=)([A-Za-z0-9_-]{6,})/);
  return m ? m[1] : '';
}

function embedUrl(url = '') {
  const id = youTubeId(url);
  return id ? `https://www.youtube-nocookie.com/embed/${id}?rel=0&modestbranding=1&autoplay=1` : '';
}

function initials(name = '') {
  return String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((w) => w[0])
    .join('')
    .toUpperCase();
}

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

export default function LessonsPage() {
  const [member, setMember] = useState(null);
  const [checking, setChecking] = useState(true);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('signin');

  const [lessons, setLessons] = useState([]);
  // ROUND 60 — set when the API says the email is not confirmed yet
  const [gate, setGate] = useState({ locked: false, email: '' });
  const [openLesson, setOpenLesson] = useState(null);
  const [thread, setThread] = useState([]);
  const [threadBusy, setThreadBusy] = useState(false);
  const [askText, setAskText] = useState('');
  const [askBusy, setAskBusy] = useState(false);
  const [askNote, setAskNote] = useState('');
  const [replyDraft, setReplyDraft] = useState({});
  const [replyBusy, setReplyBusy] = useState(null);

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

  const loadLessons = useCallback(() => {
    if (!member) return Promise.resolve();
    return fetch('/api/lessons')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        setLessons(d?.lessons || []);
        setGate({ locked: !!d?.locked, email: d?.email || member?.email || '' });
      })
      .catch(() => {});
  }, [member]);

  useEffect(() => {
    loadLessons();
  }, [loadLessons]);

  async function loadThread(lessonId) {
    setThreadBusy(true);
    try {
      const res = await fetch(`/api/lessons/thread?lesson=${encodeURIComponent(lessonId)}`);
      const data = await res.json();
      if (res.ok) setThread(data.thread || []);
    } catch {
      /* a quiet fail just means no thread yet */
    } finally {
      setThreadBusy(false);
    }
  }

  function openLessonCard(lesson) {
    setOpenLesson(lesson);
    setThread([]);
    setAskNote('');
    setAskText('');
    loadThread(lesson.id);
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
      setAskNote('Sent — the team answers right here.');
      loadThread(openLesson.id);
    } catch {
      setAskNote('Could not send your question.');
    } finally {
      setAskBusy(false);
    }
  }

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
      loadThread(openLesson.id);
    } catch {
      setAskNote('Could not send your reply.');
    } finally {
      setReplyBusy(null);
    }
  }

  return (
    <>
      <Navbar onRegister={() => openAuth('register')} onSignIn={() => openAuth('signin')} />

      <section className="an-hero les-hero">
        <div className="aurora aurora-a" aria-hidden="true" />
        <div className="container">
          <SectionBar
            label="Lessons"
            meta={
              gate.locked
                ? 'Confirm your email · members only'
                : `${lessons.length} video${lessons.length === 1 ? '' : 's'} · members only`
            }
          />
          <h1>
            Learn with us,
            <span className="accent"> at your pace.</span>
          </h1>
          <p className="an-hero-sub">
            Every lesson our team recorded — watch it right here in the site, then ask anything
            about it. Your question goes straight to the admin and the answer appears under the
            video.
          </p>

          <div className="an-hero-cta">
            {member ? (
              <Link href="/dashboard" className="btn btn-glass">
                Back to dashboard
              </Link>
            ) : (
              <>
                <button className="btn btn-primary" onClick={() => openAuth('signin')}>
                  Sign in to watch
                </button>
                <button className="btn btn-glass" onClick={() => openAuth('register')}>
                  Register
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      <div className="container an-body les-body">
        {checking ? (
          <div className="les-loading">Loading the lesson library…</div>
        ) : !member ? (
          <div className="les-lock">
            <span className="les-lock-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
                <path d="M8.5 10.5V8a3.5 3.5 0 1 1 7 0v2.5" />
              </svg>
            </span>
            <b>Lessons are for members.</b>
            <p>Sign in to your CeylonTraders account to watch every lesson and ask questions.</p>
            <button className="btn btn-primary btn-sm" onClick={() => openAuth('signin')}>
              Sign in
            </button>
          </div>
        ) : gate.locked ? (
          <EmailGateCard
            what="lessons"
            email={gate.email}
            onVerified={() => loadLessons()}
          />
        ) : lessons.length === 0 ? (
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
      </div>

      <Footer />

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
