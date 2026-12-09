'use client';
import { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import AuthModal from '../../components/AuthModal';
import LiveChat from '../../components/LiveChat';
import Reveal from '../../components/Reveal';
import SectionBar from '../../components/SectionBar';

// ROUND 53 — the analysis composer asks for the market, not the broker
const MARKETS = ['CFD', 'Crypto'];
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

  // tabs: everyone's analysis | only mine
  const [tab, setTab] = useState('all');
  // replies + likes
  const [replyTo, setReplyTo] = useState(null);
  const [replyDraft, setReplyDraft] = useState({});
  const [replyBusy, setReplyBusy] = useState('');
  const [feedErr, setFeedErr] = useState('');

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

  async function publish(e, quick = false) {
    e?.preventDefault?.();
    setFormErr('');
    setFormMsg('');

    // Click Now skips the browser's own validation, so check the basics here
    if (String(form.title || '').trim().length < 4) {
      setFormErr('Give your analysis a clear title first.');
      return;
    }
    if (String(form.body || '').trim().length < 15) {
      setFormErr('Write a little more in “Your reasoning” first.');
      return;
    }

    setSubmitting(quick ? 'quick' : 'normal');
    try {
      const res = await fetch('/api/analysis', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...form, quick_share: quick }),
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

  async function submitReply(postId, parentId) {
    const body = (replyDraft[parentId] || '').trim();
    if (!body) return;
    setReplyBusy(parentId);
    setFeedErr('');
    try {
      const res = await fetch('/api/analysis', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'comment', post_id: postId, parent_id: parentId, body }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFeedErr(data.error || 'Could not send that reply.');
        return;
      }
      setReplyDraft({ ...replyDraft, [parentId]: '' });
      setReplyTo(null);
      await load();
    } catch {
      setFeedErr('Network error. Please try again.');
    } finally {
      setReplyBusy('');
    }
  }

  // Optimistic like: the heart fills instantly, then the server confirms.
  async function likeComment(postId, commentId) {
    if (!isExisting) return openAuth('signin');
    setFeedErr('');

    const flip = (list, force) =>
      list.map((p) =>
        p.id !== postId
          ? p
          : {
              ...p,
              comments: (p.comments || []).map((c) => {
                if (c.id !== commentId) return c;
                if (force) return { ...c, liked: force.liked, like_count: force.count };
                return {
                  ...c,
                  liked: !c.liked,
                  like_count: Math.max(0, (c.like_count || 0) + (c.liked ? -1 : 1)),
                };
              }),
            }
      );

    setPosts((list) => flip(list));
    setMine((list) => flip(list));

    try {
      const res = await fetch('/api/analysis', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'like', comment_id: commentId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Could not save that like.');
      const force = { liked: !!data.liked, count: data.like_count || 0 };
      setPosts((list) => flip(list, force));
      setMine((list) => flip(list, force));
    } catch (err) {
      // put the heart back where it was
      setPosts((list) => flip(list));
      setMine((list) => flip(list));
      setFeedErr(err.message);
    }
  }


  /* ---------------- rendering helpers ---------------- */

  function commentRow(p, c, isReply) {
    const open = replyTo === c.id;
    return (
      <div className={`an-comment${isReply ? ' is-reply' : ''}`}>
        <span className="an-comment-avatar">
          {c.member_avatar ? <img src={c.member_avatar} alt="" /> : initials(c.member_name)}
        </span>
        <div className="an-comment-main">
          <b>
            {c.member_name}
            {c.mine && <em className="an-you">you</em>}
          </b>
          <p>{c.body}</p>

          <div className="an-comment-actions">
            <time>{when(c.created_at)}</time>
            {isExisting && (
              <>
                <button
                  type="button"
                  className={`an-like${c.liked ? ' is-on' : ''}`}
                  onClick={() => likeComment(p.id, c.id)}
                  aria-pressed={!!c.liked}
                  aria-label={c.liked ? 'Remove like' : 'Like this comment'}
                >
                  <svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
                    <path
                      d="M12 20.2s-7.2-4.4-7.2-9.4A4.1 4.1 0 0 1 12 7a4.1 4.1 0 0 1 7.2 3.8c0 5-7.2 9.4-7.2 9.4z"
                      fill={c.liked ? 'currentColor' : 'none'}
                      stroke="currentColor"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                  <span>{c.like_count || 0}</span>
                </button>
                <button
                  type="button"
                  className={`an-reply${open ? ' is-open' : ''}`}
                  onClick={() => setReplyTo(open ? null : c.id)}
                >
                  {open ? 'Cancel' : 'Reply'}
                </button>
              </>
            )}
          </div>

        </div>
      </div>
    );
  }

  function replyForm(p, c) {
    if (replyTo !== c.id) return null;
    return (
      <form
        className="an-reply-form"
        onSubmit={(e) => {
          e.preventDefault();
          submitReply(p.id, c.id);
        }}
      >
        <input
          autoFocus
          value={replyDraft[c.id] || ''}
          onChange={(e) => setReplyDraft({ ...replyDraft, [c.id]: e.target.value })}
          placeholder="Write a reply..."
        />
        <button disabled={replyBusy === c.id} aria-label="Send reply">
          {replyBusy === c.id ? <span className="spinner" /> : '\u27a4'}
        </button>
      </form>
    );
  }

  function commentsBlock(p) {
    const all = p.comments || [];
    const roots = all.filter((c) => !c.parent_id);
    const replyTotal = all.length - roots.length;

    return (
      <div className="an-comments">
        {all.length > 0 && (
          <div className="an-comments-head">
            <b>
              {all.length} comment{all.length === 1 ? '' : 's'}
            </b>
            {replyTotal > 0 && (
              <span>
                {replyTotal} repl{replyTotal === 1 ? 'y' : 'ies'}
              </span>
            )}
          </div>
        )}

        {roots.map((c) => {
          const replies = all.filter((r) => r.parent_id === c.id);
          return (
            <div key={c.id} className="an-thread">
              {commentRow(p, c, false)}
              {replies.length > 0 && (
                <div className="an-replies">
                  {replies.map((r) => (
                    <div key={r.id}>{commentRow(p, r, true)}</div>
                  ))}
                </div>
              )}
              {/* the reply box sits at the end of the thread */}
              {replyForm(p, c)}
              {replies.filter((r) => r.id === replyTo).map((r) => replyForm(p, r))}
            </div>
          );
        })}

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
              onChange={(e) => setCommentDraft({ ...commentDraft, [p.id]: e.target.value })}
              placeholder="Add to the discussion..."
            />
            <button disabled={commentBusy === p.id} aria-label="Send">
              {commentBusy === p.id ? <span className="spinner" /> : '\u27a4'}
            </button>
          </form>
        ) : (
          <button className="an-comment-lock" onClick={() => openAuth('signin')}>
            Sign in as an existing member to join the discussion
          </button>
        )}
      </div>
    );
  }

  function renderPost(p, i, own) {
    return (
      <Reveal key={p.id} delay={i * 50}>
        <article className="an-card">
          {p.image && (
            <div className="an-image">
              <img src={p.image} alt="Chart screenshot" loading="lazy" />
              <span className="an-image-note">Temporary image</span>
            </div>
          )}

          <div className="an-chips">
            {own && (
              <span className={`an-status is-${p.status}`}>
                {p.status === 'approved'
                  ? 'Approved · live for members'
                  : p.status === 'rejected'
                  ? 'Rejected'
                  : 'Pending · waiting for admin'}
              </span>
            )}
            {own && p.quick_share && (
              <span className="an-status is-quick">
                <svg viewBox="0 0 24 24" aria-hidden="true">
                  <path d="M13 2 4.5 13.2h6.1L10 22l8.6-11.4h-6.2L13 2Z" fill="currentColor" />
                </svg>
                Quick share
              </span>
            )}
            {p.direction && <span className={`an-chip is-${p.direction}`}>{p.direction}</span>}
            {p.pair && <span className="an-chip">{p.pair}</span>}
            {p.timeframe && <span className="an-chip">{p.timeframe}</span>}
            {p.platform && <span className="an-chip is-platform">{p.platform}</span>}
          </div>

          <h3>{p.title}</h3>
          <p className="an-text">{p.body}</p>

          <div className="an-author">
            <span className="an-avatar">
              {p.member_avatar ? <img src={p.member_avatar} alt="" /> : initials(p.member_name)}
            </span>
            <span>
              <b>{p.member_name}</b>
              <em>
                <i /> Verified member · {when(p.approved_at || p.created_at)}
              </em>
            </span>
          </div>

          {own && p.admin_note && (
            <div className="an-note">
              <b>Note from the admin</b>
              <p>{p.admin_note}</p>
            </div>
          )}

          {commentsBlock(p)}
        </article>
      </Reveal>
    );
  }

  return (
    <>
      <Navbar onRegister={() => openAuth('register')} onSignIn={() => openAuth('signin')} />

      <section className="an-hero">
        <div className="aurora aurora-a" aria-hidden="true" />
        <div className="container">
          <SectionBar label="Analyze Discussion" meta="Existing members · admin approved" />
          <h1>
            Chart analysis,
            <span className="accent"> shared.</span>
          </h1>
          <p className="an-hero-sub">
            Post your setup, explain the reasoning, and discuss it with the other verified members.
            An admin checks every post first. Press{' '}
            <b>Click Now</b> if you want it approved quickly — that emails the admin. Follow your own
            posts, and their pending or approved state, under <b>My analysis</b>.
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
              Every analysis is checked by an admin before other members see it. Chart screenshots
              are deleted automatically after a few days to keep the database light.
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
                    required
                  >
                    <option value="">Select…</option>
                    {MARKETS.map((p) => (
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
                <button className="btn btn-primary btn-sm" disabled={!!submitting}>
                  {submitting === 'normal' ? <span className="spinner" /> : 'Publish analysis'}
                </button>

                <div className="an-quick">
                  <span className="an-quick-ask">Do You Want Quickly Share?</span>
                  <button
                    type="button"
                    className={`an-quick-btn${submitting === 'quick' ? ' is-busy' : ''}`}
                    onClick={(e) => publish(e, true)}
                    disabled={!!submitting}
                  >
                    {submitting === 'quick' ? (
                      <span className="spinner" />
                    ) : (
                      <>
                        <span className="an-quick-spark" aria-hidden="true">
                          <svg viewBox="0 0 24 24">
                            <path
                              d="M13 2 4.5 13.2h6.1L10 22l8.6-11.4h-6.2L13 2Z"
                              fill="currentColor"
                            />
                          </svg>
                        </span>
                        Click Now
                      </>
                    )}
                  </button>
                </div>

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

              <p className="an-quick-hint">
                <b>Publish</b> sends it for approval quietly — no email. <b>Click Now</b> emails the
                admin so it is approved fast.
              </p>
            </form>
          </section>
        )}

        {/* ---------- tabs ---------- */}
        <section className="an-feed-head">
          <SectionBar
            label="Community"
            meta={tab === 'mine' ? `${mine.length} of yours` : `${posts.length} published`}
          />
          <h2>{tab === 'mine' ? 'Your analysis.' : 'The discussion.'}</h2>

          <div className="an-tabs" role="tablist" aria-label="Analysis filter">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'all'}
              className={tab === 'all' ? 'is-on' : ''}
              onClick={() => setTab('all')}
            >
              All analysis
            </button>
            {isExisting ? (
              <button
                type="button"
                role="tab"
                aria-selected={tab === 'mine'}
                className={tab === 'mine' ? 'is-on' : ''}
                onClick={() => setTab('mine')}
              >
                My analysis{mine.length ? ` · ${mine.length}` : ''}
              </button>
            ) : (
              <button type="button" className="an-tabs-lock" onClick={() => openAuth('signin')}>
                My analysis · sign in
              </button>
            )}
          </div>

          {feedErr && <div className="an-feed-err">{feedErr}</div>}
        </section>

        {loading ? (
          <div className="an-empty">
            <span className="spinner" />
          </div>
        ) : tab === 'mine' ? (
          isExisting ? (
            mine.length === 0 ? (
              <div className="an-empty">
                <b>You have not shared an analysis yet.</b>
                <p>Publish your first setup — every existing member sees it straight away.</p>
              </div>
            ) : (
              <div className="an-grid">{mine.map((p, i) => renderPost(p, i, true))}</div>
            )
          ) : (
            <div className="an-empty">
              <b>My analysis is for existing members.</b>
              <p>
                Sign in with an existing-member account, or ask an admin to approve your platform ID.
              </p>
              <button className="btn btn-primary btn-sm" onClick={() => openAuth('signin')}>
                Sign in
              </button>
            </div>
          )
        ) : posts.length === 0 ? (
          <div className="an-empty">
            <b>No analysis published yet.</b>
            <p>Be the first — sign in as an existing member and share your setup.</p>
          </div>
        ) : (
          <div className="an-grid">{posts.map((p, i) => renderPost(p, i, false))}</div>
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
