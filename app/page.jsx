'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AuthModal from '../components/AuthModal';
import LiveChat from '../components/LiveChat';
import Reveal from '../components/Reveal';
import SectionBar from '../components/SectionBar';
import { SocialRow, SOCIALS } from '../components/SocialIcons';

const PLATFORMS = [
  {
    name: 'Exness',
    mark: 'E',
    desc: "One of the world's most trusted brokers. Tight spreads, instant withdrawals and deep liquidity.",
    url: 'https://www.exness.com',
    tag: 'Most popular',
  },
  {
    name: 'Neex',
    mark: 'N',
    desc: 'A reliable Forex and CFD platform with flexible leverage and a clean, fast trading terminal.',
    url: 'https://www.neex.com',
    tag: 'Recommended',
  },
  {
    name: 'Mexc',
    mark: 'M',
    desc: 'A global crypto exchange with over a thousand listed coins, deep books and low fees.',
    url: 'https://www.mexc.com',
    tag: 'Crypto',
  },
  {
    name: 'Weex',
    mark: 'W',
    desc: 'Simple, secure and beginner friendly — a smooth entry point into crypto and derivatives.',
    url: 'https://www.weex.com',
    tag: 'Beginner friendly',
  },
];

const FEATURES = [
  {
    icon: '◎',
    title: 'Quality signals',
    desc: 'Every setup is analysed by our team before it reaches the group. No noise, no guesswork.',
  },
  {
    icon: '◆',
    title: 'Members-only group',
    desc: 'A private space for verified members. Quality is protected, so the conversation stays useful.',
  },
  {
    icon: '▲',
    title: 'Proven members',
    desc: 'Consistent results are shared openly in our feedback section. Real people, real numbers.',
  },
  {
    icon: '◈',
    title: 'Expert support',
    desc: 'Direct access to our team on WhatsApp and Telegram, whenever the market moves.',
  },
  {
    icon: '▣',
    title: 'Free education',
    desc: 'From your first chart to risk management — the fundamentals are taught inside the group.',
  },
  {
    icon: '⚡',
    title: 'Fast response',
    desc: 'Live chat, WhatsApp and Telegram. You are never left waiting on a question.',
  },
];

const STATIC_FEEDBACKS = [
  {
    name: 'Kasun P.',
    rating: 5,
    message:
      'Joining CeylonTraders completely changed how I trade. The signals are accurate and the timing is clear.',
  },
  {
    name: 'Nimal S.',
    rating: 5,
    message:
      'The support team is genuinely excellent. They answer at any hour and explain the reasoning, not just the trade.',
  },
  {
    name: 'Sanduni K.',
    rating: 5,
    message:
      'I started as a complete beginner. Everything was explained from the ground up. Highly recommended.',
  },
];

const FAQS = [
  {
    q: 'Is there a fee to join?',
    a: 'No. CeylonTraders is free to join. Register on this site and you will be able to access our private group at no cost.',
  },
  {
    q: 'I already have a trading account. How do I join?',
    a: 'Register as an Existing Member. Select your platform (Exness, Neex, Mexc or Weex) and enter your ID. Once an admin verifies it, you can sign in normally.',
  },
  {
    q: 'Why do I see “Id Not Approved By Admin” when signing in?',
    a: 'The ID you entered has not been verified yet. An email is sent to our admin automatically, and as soon as it is approved you can sign in. If you need it urgently, message us on WhatsApp.',
  },
  {
    q: 'I am a complete beginner. Can I still join?',
    a: 'Absolutely. Beginners are welcome. The basics of trading, risk and platform setup are taught inside the group at no cost.',
  },
];

export default function HomePage() {
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('register');
  const [feedbacks, setFeedbacks] = useState(STATIC_FEEDBACKS);
  const [fbForm, setFbForm] = useState({ name: '', email: '', rating: 5, message: '' });
  const [fbMsg, setFbMsg] = useState('');
  const [fbError, setFbError] = useState('');

  useEffect(() => {
    fetch('/api/feedback')
      .then((r) => r.json())
      .then((data) => {
        if (data.feedbacks && data.feedbacks.length > 0) setFeedbacks(data.feedbacks);
      })
      .catch(() => {});
  }, []);

  function openAuth(mode) {
    setAuthMode(mode);
    setAuthOpen(true);
  }

  async function submitFeedback(e) {
    e.preventDefault();
    setFbMsg('');
    setFbError('');
    try {
      const res = await fetch('/api/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(fbForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setFbError(data.error || 'We could not send your feedback.');
        return;
      }
      setFbMsg(data.message);
      setFbForm({ name: '', email: '', rating: 5, message: '' });
      const list = await fetch('/api/feedback').then((r) => r.json());
      if (list.feedbacks?.length) setFeedbacks(list.feedbacks);
    } catch {
      setFbError('Network error. Please try again.');
    }
  }

  return (
    <>
      <Navbar onRegister={() => openAuth('register')} onSignIn={() => openAuth('signin')} />

      {/* ===================== HERO ===================== */}
      <section className="hero" id="home">
        <div className="aurora aurora-a" aria-hidden="true" />
        <div className="aurora aurora-b" aria-hidden="true" />
        <div className="aurora aurora-c" aria-hidden="true" />
        <div className="container">
          <span className="hero-badge">Sri Lanka&apos;s trusted trading community</span>

          <h1>
            Trade smarter.
            <span className="accent">Grow together.</span>
          </h1>

          <p>
            CeylonTraders brings together Forex and Crypto traders around Exness, Neex, Mexc and
            Weex — with quality signals, direct support and a members-only group.
          </p>

          <div className="hero-cta">
            <button className="btn btn-primary" onClick={() => openAuth('register')}>
              Register free
            </button>
            <button className="btn btn-glass" onClick={() => openAuth('signin')}>
              Sign In
            </button>
          </div>

          <div className="hero-glass-row">
            <div className="glass-chip">
              <span className="dot" />
              <div>
                <small>Signals</small>
                <b>Daily updates</b>
              </div>
            </div>
            <div className="glass-chip">
              <span className="dot" />
              <div>
                <small>Support</small>
                <b>Around the clock</b>
              </div>
            </div>
            <div className="glass-chip">
              <span className="dot" />
              <div>
                <small>Access</small>
                <b>Members only</b>
              </div>
            </div>
            <div className="glass-chip">
              <span className="dot" />
              <div>
                <small>Platforms</small>
                <b>Exness · Neex · Mexc · Weex</b>
              </div>
            </div>
          </div>

          <div className="hero-stats">
            <div className="stat-card">
              <b>1000+</b>
              <span>Members</span>
            </div>
            <div className="stat-card">
              <b>4</b>
              <span>Platforms</span>
            </div>
            <div className="stat-card">
              <b>24/7</b>
              <span>Support</span>
            </div>
            <div className="stat-card">
              <b>Free</b>
              <span>To join</span>
            </div>
          </div>
        </div>
      </section>

      {/* ===================== PLATFORMS (dark) ===================== */}
      <section className="section section-dark" id="platforms">
        <div className="container">
          <Reveal>
            <div className="section-head">
              <SectionBar label="Platforms" meta="Exness · Neex · Mexc · Weex" />
              <h2 className="section-title">
                Four platforms.
                <span className="accent"> One community.</span>
              </h2>
              <p className="section-sub">
                Trade on the platform that suits you. Every member is verified, so the group stays
                clean and the quality holds.
              </p>
            </div>
          </Reveal>

          <div className="grid-4">
            {PLATFORMS.map((p) => (
              <Reveal key={p.name}>
                <div className="card platform-card">
                  <div className="platform-logo">{p.mark}</div>
                  <h3>{p.name}</h3>
                  <p>{p.desc}</p>
                  <span className="tag">{p.tag}</span>
                  <div className="card-cta">
                    <a
                      className="btn btn-glass btn-sm"
                      href={p.url}
                      target="_blank"
                      rel="noreferrer"
                    >
                      Open {p.name}
                    </a>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== WHY US ===================== */}
      <section className="section section-soft" id="why">
        <div className="container">
          <Reveal>
            <div className="section-head">
              <SectionBar label="Why us" meta="Verified members · Real support" />
              <h2 className="section-title">
                Why CeylonTraders.
              </h2>
              <p className="section-sub">
                A community built on verification, not volume. Here is what makes the difference.
              </p>
            </div>
          </Reveal>

          <div className="grid-3">
            {FEATURES.map((f) => (
              <Reveal key={f.title}>
                <div className="card">
                  <div className="card-icon">
                    <span>{f.icon}</span>
                  </div>
                  <h3>{f.title}</h3>
                  <p>{f.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <div className="glass-rule" aria-hidden="true" />

      {/* ===================== HOW IT WORKS ===================== */}
      <section className="section">
        <div className="container">
          <Reveal>
            <div className="section-head">
              <SectionBar label="How it works" meta="Under five minutes" />
              <h2 className="section-title">Three steps in.</h2>
              <p className="section-sub">From the homepage to the private group.</p>
            </div>
          </Reveal>

          <div className="grid-3">
            <Reveal delay={0}>
              <div className="card">
                <div className="step-num">1</div>
                <h3>Create your account</h3>
                <p>
                  Tap Register, choose New Member or Existing Member, and fill in your details. It
                  is completely free.
                </p>
              </div>
            </Reveal>
            <Reveal delay={80}>
              <div className="card">
                <div className="step-num">2</div>
                <h3>Verify your platform ID</h3>
                <p>
                  Open an account on Exness, Neex, Mexc or Weex and submit your ID. Existing members
                  are approved by our admin.
                </p>
              </div>
            </Reveal>
            <Reveal delay={160}>
              <div className="card">
                <div className="step-num">3</div>
                <h3>Join the group</h3>
                <p>
                  Sign in to reach the members area — daily signals, direct support and a community
                  that trades seriously.
                </p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ===================== FEEDBACK ===================== */}
      <section className="section section-soft" id="feedback">
        <div className="container">
          <Reveal>
            <div className="section-head">
              <SectionBar label="Feedback" meta="From verified members" />
              <h2 className="section-title">In their words.</h2>
              <p className="section-sub">Feedback from members who trade with us.</p>
            </div>
          </Reveal>

          <div className="grid-3">
            {feedbacks.slice(0, 6).map((f, i) => (
              <Reveal key={f.id || i}>
                <div className="card feedback-card">
                  <div className="stars">
                    {'★'.repeat(f.rating)}
                    {'☆'.repeat(5 - f.rating)}
                  </div>
                  <blockquote>“{f.message}”</blockquote>
                  <div className="who">{f.name}</div>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal>
            <div className="card" style={{ marginTop: 24 }}>
              <h3>Share your experience</h3>
              <p style={{ marginBottom: 22 }}>
                If you are trading with us, your feedback helps other members decide.
              </p>

              {fbError && <div className="form-error">{fbError}</div>}
              {fbMsg && <div className="form-success">{fbMsg}</div>}

              <form onSubmit={submitFeedback}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Name</label>
                    <input
                      value={fbForm.name}
                      onChange={(e) => setFbForm({ ...fbForm, name: e.target.value })}
                      required
                      placeholder="Your name"
                    />
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <input
                      type="email"
                      value={fbForm.email}
                      onChange={(e) => setFbForm({ ...fbForm, email: e.target.value })}
                      required
                      placeholder="you@example.com"
                    />
                  </div>
                </div>
                <div className="form-group">
                  <label>Rating</label>
                  <select
                    value={fbForm.rating}
                    onChange={(e) => setFbForm({ ...fbForm, rating: Number(e.target.value) })}
                  >
                    <option value={5}>5 — Excellent</option>
                    <option value={4}>4 — Very good</option>
                    <option value={3}>3 — Good</option>
                    <option value={2}>2 — Fair</option>
                    <option value={1}>1 — Poor</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Message</label>
                  <textarea
                    rows={3}
                    value={fbForm.message}
                    onChange={(e) => setFbForm({ ...fbForm, message: e.target.value })}
                    required
                    placeholder="Your experience with CeylonTraders..."
                  />
                </div>
                <button className="btn btn-primary btn-block">Submit feedback</button>
              </form>
            </div>
          </Reveal>
        </div>
      </section>

      <div className="glass-rule" aria-hidden="true" />

      {/* ===================== FAQ ===================== */}
      <section className="section">
        <div className="container" style={{ maxWidth: 820 }}>
          <Reveal>
            <div className="section-head">
              <SectionBar label="FAQ" meta="Everything you need to know" />
              <h2 className="section-title">Questions.</h2>
            </div>
          </Reveal>
          <div>
            {FAQS.map((f) => (
              <Reveal key={f.q}>
                <div className="faq-item">
                  <h4>{f.q}</h4>
                  <p>{f.a}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ===================== CTA (dark) ===================== */}
      <section className="section section-dark" id="contact-cta">
        <div className="container" style={{ textAlign: 'center' }}>
          <Reveal>
            <SectionBar label="Get started" meta="Free to join" />
            <h2 className="section-title" style={{ fontSize: 'clamp(2rem, 5vw, 3.4rem)' }}>
              Start today.
            </h2>
            <p className="section-sub" style={{ marginBottom: 32 }}>
              Register once, verify your ID, and you are in. Membership is free.
            </p>

            <div
              style={{
                display: 'flex',
                gap: 12,
                justifyContent: 'center',
                flexWrap: 'wrap',
                marginBottom: 34,
              }}
            >
              <button
                className="btn btn-primary"
                style={{ background: '#fff', color: '#000', borderColor: '#fff' }}
                onClick={() => openAuth('register')}
              >
                Register free
              </button>
              <Link
                className="btn"
                href="/contact"
                style={{ borderColor: 'rgba(255,255,255,.28)', color: '#f5f5f7' }}
              >
                Contact us
              </Link>
            </div>

            <div style={{ display: 'flex', justifyContent: 'center' }}>
              <SocialRow />
            </div>

            <p style={{ marginTop: 26, fontSize: '13px' }}>
              <a href={SOCIALS.whatsapp1} target="_blank" rel="noreferrer">
                +94 72 266 0999
              </a>{' '}
              ·{' '}
              <a href={SOCIALS.whatsapp2} target="_blank" rel="noreferrer">
                +94 76 736 9158
              </a>{' '}
              ·{' '}
              <a href={SOCIALS.telegram} target="_blank" rel="noreferrer">
                @CeylonTraders18
              </a>
            </p>
          </Reveal>
        </div>
      </section>

      <Footer />
      <AuthModal open={authOpen} initialMode={authMode} onClose={() => setAuthOpen(false)} />
      <LiveChat />
    </>
  );
}
