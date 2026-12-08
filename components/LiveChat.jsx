'use client';
import { useEffect, useRef, useState } from 'react';
import { DESIGNER } from '../lib/designer';
import { FacebookIcon, WhatsAppIcon } from './SocialIcons';

const STORAGE_KEY = 'ct_livechat_session';


// A bundled avatar means the bot always has a face, even before an admin
// uploads one — no more empty "CT" box in the chat.
const BOT_AVATAR_FALLBACK = '/bots/bot-1.svg';
const SUPPORT_AVATAR = '/bots/support.svg';

function keepImg(src, fallback) {
  return {
    src: src || fallback,
    alt: '',
    loading: 'lazy',
    onError: (e) => {
      if (e.currentTarget.dataset.fell) return;
      e.currentTarget.dataset.fell = '1';
      e.currentTarget.src = fallback;
    },
  };
}

function timeLabel(iso) {
  try {
    return new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

export default function LiveChat() {
  const [open, setOpen] = useState(false);
  // the designer's social icons stay hidden until the name is tapped
  const [creditOpen, setCreditOpen] = useState(false);
  const [view, setView] = useState('bot'); // bot | handoff | live
  const [bot, setBot] = useState({
    name: 'CeylonTraders Assistant',
    avatar: '',
    greeting: 'Hi! Ask me anything about CeylonTraders — in English or සිංහල.',
    aiReady: false,
    liveOnline: true,
  });

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [typing, setTyping] = useState(false);

  // live chat state
  const [session, setSession] = useState(null);
  const [liveMessages, setLiveMessages] = useState([]);
  const [liveStatus, setLiveStatus] = useState('open');
  const [form, setForm] = useState({ name: '', email: '', reason: '' });
  const [formError, setFormError] = useState('');
  const [formBusy, setFormBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [noticeKind, setNoticeKind] = useState('');

  const bodyRef = useRef(null);
  const inputRef = useRef(null);

  /* ---------------- boot: identity + saved session ---------------- */
  useEffect(() => {
    fetch('/api/chat')
      .then((r) => r.json())
      .then((d) => {
        if (d?.bot) {
          setBot((b) => ({ ...b, ...d.bot }));
          setMessages([{ from: 'bot', text: d.bot.greeting }]);
        }
      })
      .catch(() => setMessages([{ from: 'bot', text: 'Hi! How can I help you today?' }]));

    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const saved = JSON.parse(raw);
        if (saved?.id && saved?.token) setSession(saved);
      }
    } catch {
      /* ignore */
    }
  }, []);

  /* keep the conversation pinned to the bottom */
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = bodyRef.current.scrollHeight;
  }, [messages, liveMessages, typing, view, open]);

  useEffect(() => {
    if (open && view === 'bot') inputRef.current?.focus();
  }, [open, view]);

  /* ---------------- verify a saved session ---------------- */
  useEffect(() => {
    if (!session) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch(
          `/api/livechat?id=${session.id}&token=${session.token}`
        );
        if (cancelled) return;
        if (!res.ok) {
          localStorage.removeItem(STORAGE_KEY);
          setSession(null);
          return;
        }
        const data = await res.json();
        setLiveMessages(data.messages || []);
        setLiveStatus(data.session?.status || 'open');
        setView('live');
      } catch {
        /* stay quiet */
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [session]);

  /* ---------------- poll while a live chat is open ---------------- */
  useEffect(() => {
    if (!session || view !== 'live' || !open) return;
    let alive = true;

    const tick = async () => {
      try {
        const res = await fetch(`/api/livechat?id=${session.id}&token=${session.token}`);
        if (!alive) return;
        if (res.status === 404) {
          localStorage.removeItem(STORAGE_KEY);
          setSession(null);
          setView('bot');
          return;
        }
        const data = await res.json();
        setLiveMessages(data.messages || []);
        setLiveStatus(data.session?.status || 'open');
      } catch {
        /* offline for a moment — try again next tick */
      }
    };

    tick();
    const timer = setInterval(tick, 4000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [session, view, open]);

  /* ---------------- bot conversation ---------------- */
  async function sendToBot(text) {
    const msg = (text ?? input).trim();
    if (!msg || typing) return;

    const history = messages
      .filter((m) => m.from === 'user' || m.from === 'bot')
      .map((m) => ({ role: m.from === 'user' ? 'user' : 'assistant', content: m.text }));

    setMessages((m) => [...m, { from: 'user', text: msg }]);
    setInput('');
    setTyping(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ message: msg, history }),
      });
      const data = await res.json();

      if (!res.ok) {
        setMessages((m) => [
          ...m,
          { from: 'bot', text: data.error || 'Something went wrong. Please try again.' },
        ]);
        return;
      }

      setMessages((m) => [...m, { from: 'bot', text: data.reply }]);

      if (data.requestLiveChat) {
        setNotice('');
        setNoticeKind('');
        setTimeout(() => setView('handoff'), 500);
      }

      // A real model answer clears any earlier "quota used up" hint.
      if (data.notice) {
        setNotice(data.notice);
        setNoticeKind(data.aiState || '');
      } else if (data.source === 'gemini' || data.source === 'cache') {
        setNotice('');
        setNoticeKind('');
      }
    } catch {
      setMessages((m) => [
        ...m,
        { from: 'bot', text: 'I could not reach the server. Please try again in a moment.' },
      ]);
    } finally {
      setTyping(false);
    }
  }

  /* ---------------- live chat ---------------- */
  async function startLiveChat(e) {
    e?.preventDefault();
    setFormError('');
    setFormBusy(true);
    try {
      const res = await fetch('/api/livechat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'create', ...form }),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || 'Could not open the chat.');
        return;
      }
      const next = { id: data.session.id, token: data.session.token };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      setSession(next);
      setLiveStatus('open');
      setLiveMessages([
        {
          id: 'local-1',
          sender: 'system',
          body: `Chat opened — ${form.reason}`,
          created_at: new Date().toISOString(),
        },
        {
          id: 'local-2',
          sender: 'admin',
          body: 'Chat opened — our team has been notified and will reply here shortly. You can add more details below.',
          created_at: new Date().toISOString(),
        },
      ]);
      setView('live');
      setNotice('');
    } catch {
      setFormError('Network error. Please try again.');
    } finally {
      setFormBusy(false);
    }
  }

  async function sendLive(text) {
    const msg = (text ?? input).trim();
    if (!msg || !session || liveStatus === 'closed') return;
    setInput('');

    const optimistic = {
      id: `local-${Date.now()}`,
      sender: 'member',
      body: msg,
      created_at: new Date().toISOString(),
    };
    setLiveMessages((m) => [...m, optimistic]);

    try {
      const res = await fetch('/api/livechat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'message', id: session.id, token: session.token, text: msg }),
      });
      const data = await res.json();
      if (!res.ok) {
        setLiveStatus(data.code === 'CLOSED' ? 'closed' : liveStatus);
        setNotice(data.error || 'Message not sent.');
        return;
      }
      if (data.messages) setLiveMessages(data.messages);
    } catch {
      setNotice('Message not sent. Check your connection.');
    }
  }

  function backToBot() {
    localStorage.removeItem(STORAGE_KEY);
    setSession(null);
    setLiveMessages([]);
    setLiveStatus('open');
    setView('bot');
    setForm({ name: '', email: '', reason: '' });
    setNotice('');
  }

  const isLive = view === 'live';
  const closed = isLive && liveStatus === 'closed';
  const list = isLive ? liveMessages : messages;

  return (
    <>
      {open && (
        <div className={`lc-panel${isLive ? ' is-live' : ''}`} role="dialog" aria-label="Support chat">
          {/* ---------- header ---------- */}
          <header className="lc-head">
            <span className="lc-avatar">
              <img {...keepImg(isLive ? SUPPORT_AVATAR : bot.avatar, BOT_AVATAR_FALLBACK)} />
            </span>

            <div className="lc-head-text">
              <b>{isLive ? 'CeylonTraders Support' : bot.name}</b>
              <span>
                {isLive ? (
                  closed ? (
                    <em className="is-off">Chat closed</em>
                  ) : (
                    <>
                      <i className="lc-dot" /> Live — an admin will reply here
                    </>
                  )
                ) : (
                  <>
                    <i className="lc-dot" /> AI assistant
                  </>
                )}
              </span>
            </div>

            {view === 'bot' && (
              <button
                type="button"
                className="lc-human"
                onClick={() => setView('handoff')}
                title="Contact an admin instead"
              >
                Contact Admin
              </button>
            )}

            <button className="lc-icon-btn" onClick={() => setOpen(false)} aria-label="Close chat">
              ✕
            </button>
          </header>

          {/* ---------- body ---------- */}
          <div className="lc-body" ref={bodyRef}>
            {view === 'bot' &&
              messages.map((m, i) => (
                <div key={i} className={`lc-msg ${m.from}`}>
                  {m.from === 'bot' && (
                    <span className="lc-mini">
                      <img {...keepImg(bot.avatar, BOT_AVATAR_FALLBACK)} />
                    </span>
                  )}
                  <div className="lc-bubble">
                    {String(m.text)
                      .split('\n')
                      .map((line, j) => (
                        <p key={j}>{line}</p>
                      ))}
                  </div>
                </div>
              ))}

            {view === 'bot' && typing && (
              <div className="lc-msg bot">
                <span className="lc-mini">
                  <img {...keepImg(bot.avatar, BOT_AVATAR_FALLBACK)} />
                </span>
                <div className="lc-bubble lc-typing">
                  <i />
                  <i />
                  <i />
                </div>
              </div>
            )}

            {isLive &&
              list.map((m) =>
                m.sender === 'system' ? (
                  <div key={m.id} className="lc-system">{m.body}</div>
                ) : (
                  <div key={m.id} className={`lc-msg ${m.sender === 'admin' ? 'bot' : 'user'}`}>
                    {m.sender === 'admin' && (
                      <span className="lc-mini">
                        <img {...keepImg(SUPPORT_AVATAR, SUPPORT_AVATAR)} />
                      </span>
                    )}
                    <div className="lc-bubble">
                      <p>{m.body}</p>
                      <time>{timeLabel(m.created_at)}</time>
                    </div>
                  </div>
                )
              )}

            {view === 'handoff' && (
              <div className="lc-handoff">
                <h4>Talk to our team</h4>
                <p>
                  Add your details and an admin will continue this conversation in this same window.
                  Usual reply time is a few minutes.
                </p>
                {formError && <div className="form-error">{formError}</div>}
                <form onSubmit={startLiveChat}>
                  <label>Name</label>
                  <input
                    value={form.name}
                    onChange={(e) => setForm({ ...form, name: e.target.value })}
                    placeholder="Your name"
                    required
                  />
                  <label>Email</label>
                  <input
                    type="email"
                    value={form.email}
                    onChange={(e) => setForm({ ...form, email: e.target.value })}
                    placeholder="you@example.com"
                    required
                  />
                  <label>Reason</label>
                  <textarea
                    rows={3}
                    value={form.reason}
                    onChange={(e) => setForm({ ...form, reason: e.target.value })}
                    placeholder="What do you need help with?"
                    required
                  />
                  <button className="lc-send-btn" disabled={formBusy}>
                    {formBusy ? <span className="spinner" /> : 'Start live chat'}
                  </button>
                </form>
                <button className="lc-link-btn" onClick={() => setView('bot')}>
                  ← Back to the assistant
                </button>
              </div>
            )}

            {closed && (
              <div className="lc-closed">
                <b>This chat has been closed.</b>
                <p>
                  Our team ended this conversation. You can still talk to the assistant, or start a
                  new chat whenever you need us.
                </p>
                <button className="lc-send-btn" onClick={backToBot}>
                  Chat with the assistant
                </button>
              </div>
            )}
          </div>

          {notice && (
            <div className="lc-notice">
              <span>{notice}</span>
              {noticeKind === 'quota' && (
                <button type="button" onClick={() => setView('handoff')}>
                  Live chat
                </button>
              )}
            </div>
          )}

          {/* ---------- input ---------- */}
          {view !== 'handoff' && (
          <form
            className="lc-input-row"
            onSubmit={(e) => {
              e.preventDefault();
              if (isLive) sendLive();
              else sendToBot();
            }}
          >
            <input
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={
                closed
                  ? 'This chat is closed'
                  : isLive
                  ? 'Write to our team...'
                  : 'Ask anything'
              }
              disabled={closed}
              aria-label="Message"
            />
            <button type="submit" aria-label="Send" disabled={closed || typing}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path
                  d="M2.4 8h10.2M8.9 4.3 12.6 8l-3.7 3.7"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </form>
          )}

          {/* ---------- who built and trains the assistant ---------- */}
          <div className={`lc-credit${creditOpen ? ' is-open' : ''}`}>
            <span>Trained by</span>
            <button
              type="button"
              className="lc-credit-name"
              onClick={() => setCreditOpen((v) => !v)}
              aria-expanded={creditOpen}
              aria-label={`Show ${DESIGNER.name}'s social profiles`}
            >
              {DESIGNER.name}
            </button>
            <span className="lc-credit-icons">
              <a
                href={DESIGNER.facebook}
                target="_blank"
                rel="noreferrer noopener"
                title={`${DESIGNER.name} on Facebook`}
                aria-label={`${DESIGNER.name} on Facebook`}
              >
                <FacebookIcon />
              </a>
              <a
                href={DESIGNER.whatsapp}
                target="_blank"
                rel="noreferrer noopener"
                title={`${DESIGNER.name} on WhatsApp`}
                aria-label={`${DESIGNER.name} on WhatsApp`}
              >
                <WhatsAppIcon />
              </a>
            </span>
          </div>
        </div>
      )}

      <div className={`lc-fab-wrap${open ? ' is-open' : ''}`}>
        <span className="lc-fab-label" aria-hidden="true">
          <i />
          Live Assistant
        </span>
      <button
        className={`lc-fab${open ? ' is-open' : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? 'Close chat' : 'Open chat'}
      >
        {open ? (
          <svg width="18" height="18" viewBox="0 0 18 18" aria-hidden="true">
            <path
              d="M4.5 4.5l9 9M13.5 4.5l-9 9"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.7"
              strokeLinecap="round"
            />
          </svg>
        ) : (
          <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true">
            <path
              d="M12 3.5c-4.7 0-8.5 3.2-8.5 7.2 0 2.3 1.3 4.3 3.3 5.6-.1 1-.6 2-1.4 2.9 1.6-.1 3-.7 4-1.6 1 .3 2 .4 3 .4 4.7 0 8.5-3.2 8.5-7.2S16.7 3.5 12 3.5z"
              fill="currentColor"
            />
          </svg>
        )}
      </button>
      </div>
    </>
  );
}
