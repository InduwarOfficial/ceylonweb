'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import AuthModal from '../../components/AuthModal';
import LiveChat from '../../components/LiveChat';
import Reveal from '../../components/Reveal';
import SectionBar from '../../components/SectionBar';

const PLATFORMS = ['Exness', 'Neex', 'Binance', 'Mexc', 'Weex'];
const TIMEFRAMES = ['M5', 'M15', 'M30', 'H1', 'H4', 'D1'];

const EMPTY = {
  title: '',
  platform: '',
  pair: '',
  timeframe: '',
  direction: 'neutral',
  body: '',
  image: '',
};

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
  try {
    const d = new Date(iso);
    const diff = (Date.now() - d.getTime()) / 1000;
    if (diff < 60) return 'just now';
    if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
    if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
    if (diff < 604800) return `${Math.floor(diff / 86400)}d ago`;
    return d.toLocaleDateString();
  } catch {
    return '';
  }
}

/* shrink a screenshot in the browser before it is stored */
function readImage(file) {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose an image file.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const max = 1280;
        const scale = Math.min(1, max / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(img.width * scale);
        canvas.height = Math.round(img.height * scale);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = () => reject(new Error('That image could not be read.'));
      img.src = String(reader.result);
    };
    reader.onerror = () => reject(new Error('That file could not be read.'));
    reader.readAsDataURL(file);
  });
}

export default function AnalysisPage() {
  const [member, setMember] = useState(null);
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('register');

  const [posts, setPosts] = useState([]);
  const [mine, setMine] = useState([]);
  const [loading, setLoading] = useState(true);

  const [composerOpen, setComposerOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [submitting, setSubmitting] = useState(false);
  const [formMsg, setFormMsg] = useState('');
  const [formErr, setFormErr] = useState('');

  const [commentDraft, setCommentDraft] = useState({});
  const [commentBusy, setCommentBusy] = useState('');

  const isExisting = !!member && member.member_type === 'existing';

  const load = useCallback(async () => {
    const [feed, own] = await Promise.all([
      fetch('/api/analysis').then((r) => r.json()).catch(() => ({ posts: [] })),
      fetch('/api/analysis?mine=1').then((r) => r.json()).catch(() => ({ posts: [] })),
    ]);
    setPosts(feed.posts || []);
    setMine(own.posts || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.member) setMember(d.member);
      })
      .catch(() => {});
    load();
  }, [load]);

  function openAuth(mode) {
    setAuthMode(mode);
    setAuthOpen(true);
  }

  async function pickFile(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFormErr('');
    try {
      const dataUrl = await readImage(file);
      if (dataUrl.length > 1_500_000) {
        setFormErr('That screenshot is still too large — try a smaller crop.');
        return;
      }
      setForm({ ...form, image: dataUrl });
    } catch (err) {
      setFormErr(err.message);
    }
  }

  async function publish(e) {
    e.preventDefault();
    setFormErr('');
    setFormMsg('');
    setSubmitting(true);
    try {
      const res = await fetch('/api/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormErr(data.error || 'Could not publish.');
        return;
      }
      setFormMsg(data.message);
      setForm(EMPTY);
      setComposerOpen(false);
      load();
    } catch {
      setFormErr('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  }

  async function comment(postId) {
    const body = (commentDraft[postId] || '').trim();
    if (!body) return;
    setCommentBusy(postId);
    try {
      const res = await fetch('/api/analysis', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ post_id: postId, body }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormErr(data.error);
        return;
      }
      setCommentDraft({ ...commentDraft, [postId]: '' });
      await load();
    } finally {
      setCommentBusy('');
    }
  }

  return (
    <>
      <Navbar onRegister={() => openAuth('register')} onSignIn={() => openAuth('signin')} />

      <section className="an-hero">
        <div className="aurora aurora-a" aria-hidden="true" />
        <div className="container">
          <SectionBar label="Analyze Discussion" meta="Existing members · shared instantly" />
          <h1>
            Chart analysis,
            <span className="accent"> shared.</span>
          </h1>
          <p className="an-hero-sub">
            Post your setup, explain the reasoning, and discuss it with the other verified members.
            Your analysis goes live for every existing member the moment you publish it.
          </p>

          <div className="an-hero-cta">
            {isExisting ? (
              <button className="btn btn-primary" onClick={() => setComposerOpen((v) => !v)}>
                {composerOpen ? 'Close composer' : 'Share an analysis'}
              </button>
            ) : member ? (
              <span className="an-note">
                Analysis is for existing members — your account is registered as a new member.
              </span>
            ) : (
              <>
                <button className="btn btn-primary" onClick={() => openAuth('signin')}>
                  Sign in to post
                </button>
                <button className="btn btn-glass" onClick={() => openAuth('register')}>
                  Register
                </button>
              </>
            )}
          </div>
        </div>
      </section>

      <div className="container an-body">
        {formMsg && <div className="form-success">{formMsg}</div>}
        {formErr && <div className="form-error">{formErr}</div>}

        {/* ---------- composer ---------- */}
        {isExisting && composerOpen && (
          <section className="an-composer">
            <h2>New analysis</h2>
            <p className="an-composer-sub">
              Chart screenshots are deleted automatically after a few days to keep the database light.
            </p>

            <form onSubmit={publish}>
              <div className="form-group">
                <label>Title</label>
                <input
                  value={form.title}
                  onChange={(e) => setForm({ ...form, title: e.target.value })}
                  placeholder="GOLD — H1 rejection at 2 372, sell setup"
                  required
                />
              </div>

              <div className="an-row">
                <div className="form-group">
                  <label>Platform</label>
                  <select
                    value={form.platform}
                    onChange={(e) => setForm({ ...form, platform: e.target.value })}
                  >
                    <option value="">Any</option>
                    {PLATFORMS.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Pair / symbol</label>
                  <input
                    value={form.pair}
                    onChange={(e) => setForm({ ...form, pair: e.target.value })}
                    placeholder="XAUUSD"
                  />
                </div>
                <div className="form-group">
                  <label>Timeframe</label>
                  <select
                    value={form.timeframe}
                    onChange={(e) => setForm({ ...form, timeframe: e.target.value })}
                  >
                    <option value="">—</option>
                    {TIMEFRAMES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="form-group">
                  <label>Bias</label>
                  <select
                    value={form.direction}
                    onChange={(e) => setForm({ ...form, direction: e.target.value })}
                  >
                    <option value="buy">Buy</option>
                    <option value="sell">Sell</option>
                    <option value="neutral">Neutral</option>
                  </select>
                </div>
              </div>

              <div className="form-group">
                <label>Your reasoning</label>
                <textarea
                  rows={5}
                  value={form.body}
                  onChange={(e) => setForm({ ...form, body: e.target.value })}
                  placeholder="Entry, stop loss, target and why the setup works..."
                  required
                />
              </div>

              <div className="form-group">
                <label>Chart screenshot (optional)</label>
                <div className="an-upload">
                  <input type="file" accept="image/*" onChange={pickFile} id="an-file" />
                  <label htmlFor="an-file" className="an-upload-btn">
                    Choose image
                  </label>
                  <span>{form.image ? 'Screenshot attached' : 'PNG or JPG, auto-compressed'}</span>
                  {form.image && <img src={form.image} alt="" className="an-thumb" />}
                </div>
              </div>

              <div className="an-composer-actions">
                <button className="btn btn-primary btn-sm" disabled={submitting}>
                  {submitting ? <span className="spinner" /> : 'Publish analysis'}
                </button>
                <button
                  type="button"
                  className="btn btn-glass btn-sm"
                  onClick={() => {
                    setForm(EMPTY);
                    setComposerOpen(false);
                  }}
                >
                  Cancel
                </button>
              </div>
            </form>
          </section>
        )}

        {/* ---------- my pending submissions ---------- */}
        {isExisting && mine.length > 0 && (
          <section className="an-mine">
            <h3>Your submissions</h3>
            <div className="an-mine-list">
              {mine.map((p) => (
                <div key={p.id} className={`an-mine-item is-${p.status}`}>
                  <b>{p.title}</b>
                  <span>
                    {p.status === 'pending'
                      ? 'Waiting for admin approval'
                      : p.status === 'approved'
                      ? 'Published'
                      : 'Rejected'}
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* ---------- feed ---------- */}
        <section className="an-feed-head">
          <SectionBar label="Community" meta={`${posts.length} published`} />
          <h2>The discussion.</h2>
        </section>

        {loading ? (
          <div className="an-empty">
            <span className="spinner" />
          </div>
        ) : posts.length === 0 ? (
          <div className="an-empty">
            <b>No analysis published yet.</b>
            <p>Be the first — sign in as an existing member and share your setup.</p>
          </div>
        ) : (
          <div className="an-grid">
            {posts.map((p, i) => (
              <Reveal key={p.id} delay={i * 50}>
                <article className="an-card">
                  {p.image && (
                    <div className="an-image">
                      <img src={p.image} alt="Chart screenshot" loading="lazy" />
                      <span className="an-image-note">Temporary image</span>
                    </div>
                  )}

                  <div className="an-chips">
                    {p.direction && (
                      <span className={`an-chip is-${p.direction}`}>{p.direction}</span>
                    )}
                    {p.pair && <span className="an-chip">{p.pair}</span>}
                    {p.timeframe && <span className="an-chip">{p.timeframe}</span>}
                    {p.platform && <span className="an-chip is-platform">{p.platform}</span>}
                  </div>

                  <h3>{p.title}</h3>
                  <p className="an-text">{p.body}</p>

                  <div className="an-author">
                    <span className="an-avatar">{initials(p.member_name)}</span>
                    <span>
                      <b>{p.member_name}</b>
                      <em>
                        <i /> Verified member · {when(p.approved_at || p.created_at)}
                      </em>
                    </span>
                  </div>

                  <div className="an-comments">
                    {(p.comments || []).map((c) => (
                      <div key={c.id} className="an-comment">
                        <span className="an-comment-avatar">{initials(c.member_name)}</span>
                        <div>
                          <b>{c.member_name}</b>
                          <p>{c.body}</p>
                          <em>{when(c.created_at)}</em>
                        </div>
                      </div>
                    ))}

                    {isExisting ? (
                      <form
                        className="an-comment-form"
                        onSubmit={(e) => {
                          e.preventDefault();
                          comment(p.id);
                        }}
                      >
                        <input
                          value={commentDraft[p.id] || ''}
                          onChange={(e) =>
                            setCommentDraft({ ...commentDraft, [p.id]: e.target.value })
                          }
                          placeholder="Add to the discussion..."
                        />
                        <button disabled={commentBusy === p.id} aria-label="Send">
                          {commentBusy === p.id ? <span className="spinner" /> : '➤'}
                        </button>
                      </form>
                    ) : (
                      <button className="an-comment-lock" onClick={() => openAuth('signin')}>
                        Sign in as an existing member to join the discussion
                      </button>
                    )}
                  </div>
                </article>
              </Reveal>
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
          load();
        }}
      />
      <LiveChat />
    </>
  );
}
