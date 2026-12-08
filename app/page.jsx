'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AuthModal from '../components/AuthModal';
import LiveChat from '../components/LiveChat';
import Reveal from '../components/Reveal';
import SectionBar from '../components/SectionBar';
import { SocialRow, YouTubeIcon } from '../components/SocialIcons';
import SiteImage from '../components/SiteImage';
import { platformUrl } from '../lib/platformLinks';
import MarketTape from '../components/MarketTape';

const PLATFORMS = [
  {
    name: 'Exness',
    logo: '/logos/exness.png',
    desc: "One of the world's most trusted brokers. Tight spreads, instant withdrawals and deep liquidity.",
    url: platformUrl('Exness'),
    tag: 'Most popular',
  },
  {
    name: 'Neex',
    logo: '/logos/neex.png',
    desc: 'A reliable Forex and CFD platform with flexible leverage and a clean, fast trading terminal.',
    url: platformUrl('Neex'),
    tag: 'Recommended',
  },
  {
    name: 'Binance',
    logo: '/logos/binance.png',
    desc: 'The largest crypto exchange in the world. Deep liquidity, spot and futures, and a powerful app.',
    url: platformUrl('Binance'),
    tag: 'Crypto leader',
  },
  {
    name: 'Mexc',
    logo: '/logos/mexc.png',
    desc: 'A global crypto exchange with over a thousand listed coins, deep books and low fees.',
    url: platformUrl('Mexc'),
    tag: 'Crypto',
  },
  {
    name: 'Weex',
    logo: '/logos/weex.png',
    desc: 'Simple, secure and beginner friendly — a smooth entry point into crypto and derivatives.',
    url: platformUrl('Weex'),
    tag: 'Beginner friendly',
  },
];

const FEATURES = [
  {
    icon: 'feature_signals',
    title: 'Quality signals',
    desc: 'Every setup is analysed by our team before it reaches the group. No noise, no guesswork.',
  },
  {
    icon: 'feature_group',
    title: 'Members-only group',
    desc: 'A private space for verified members. Quality is protected, so the conversation stays useful.',
  },
  {
    icon: 'feature_proven',
    title: 'Proven members',
    desc: 'Consistent results are shared openly in our feedback section. Real people, real numbers.',
  },
  {
    icon: 'feature_support',
    title: 'Expert support',
    desc: 'Direct access to our team on WhatsApp and Telegram, whenever the market moves.',
  },
  {
    icon: 'feature_education',
    title: 'Free education',
    desc: 'From your first chart to risk management — the fundamentals are taught inside the group.',
  },
  {
    icon: 'feature_fast',
    title: 'Fast response',
    desc: 'Live chat, WhatsApp and Telegram. You are never left waiting on a question.',
  },
];


const FAQS = [
  {
    q: 'Is there a fee to join?',
    a: 'No. CeylonTraders is free to join. Register on this site and you will be able to access our private group at no cost.',
  },
  {
    q: 'I already have a trading account. How do I join?',
    a: 'Register as an Existing Member. Select your platform — Exness, Neex, Binance, Mexc or Weex — and enter your ID. Once an admin verifies it, you can sign in normally.',
  },
  {
    q: 'Why do I see “Id Not Approved By Admin” when signing in?',
    a: 'The ID you entered has not been verified yet. An email is sent to our admin automatically, and as soon as it is approved you can sign in. If you need it urgently, message us on WhatsApp.',
  },
  {
    q: 'I am a complete beginner. Can I still join?',
    a: 'Absolutely. Beginners are welcome. The basics of trading, risk and platform setup are taught inside the group at no cost.',
  },
  {
    q: 'Who can leave feedback on this website?',
    a: 'Feedback can only be submitted by signed-in existing members, so every review you read here comes from a verified account. Visitors can read all feedback without signing in.',
  },
];

export default function HomePage() {
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('register');
  const [member, setMember] = useState(null);
  const [feedbacks, setFeedbacks] = useState([]);
  const [fbForm, setFbForm] = useState({ rating: 5, message: '' });
  const [fbMsg, setFbMsg] = useState('');
  const [fbError, setFbError] = useState('');
  const [fbLoading, setFbLoading] = useState(false);

  const canLeaveFeedback = !!member && member.member_type === 'existing';

  useEffect(() => {
    fetch('/api/feedback')
      .then((r) => r.json())
      .then((data) => {
        if (data.feedbacks && data.feedbacks.length > 0) setFeedbacks(data.feedbacks);
      })
      .catch(() => {});

    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.member) setMember(data.member);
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
    setFbLoading(true);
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
      setFbForm({ rating: 5, message: '' });
      const list = await fetch('/api/feedback').then((r) => r.json());
      if (list.feedbacks?.length) setFeedbacks(list.feedbacks);
    } catch {
      setFbError('Network error. Please try again.');
    } finally {
      setFbLoading(false);
    }
  }

  // account-creation videos (Admin → Guides)
  const [guides, setGuides] = useState([]);
  const [armedGuide, setArmedGuide] = useState(null); // thumbnail tapped, YouTube icon showing

  // hero watermark strength — set from Admin → Appearance
  const [heroLogo, setHeroLogo] = useState(8);
  const [heroLogoUrl, setHeroLogoUrl] = useState('');

  // account-creation guidance videos
  useEffect(() => {
    fetch('/api/guides')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.guides) setGuides(d.guides.filter((g) => g.youtube_url));
      })
      .catch(() => {});
  }, []);

  function openGuide(g) {
    // count the open, then hand the visitor to YouTube
    fetch('/api/guides/click', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ id: g.id }),
    }).catch(() => {});
    window.open(g.youtube_url, '_blank', 'noopener,noreferrer');
    setArmedGuide(null);
  }
  useEffect(() => {
    fetch('/api/settings')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d?.settings) return;
        if (Number.isFinite(Number(d.settings.hero_logo_opacity))) {
          setHeroLogo(Number(d.settings.hero_logo_opacity));
        }
        if (d.settings.hero_logo_url) setHeroLogoUrl(d.settings.hero_logo_url);
      })
      .catch(() => {});
  }, []);

  return (
    <>
      <Navbar onRegister={() => openAuth('register')} onSignIn={() => openAuth('signin')} />

      {/* ===================== HERO ===================== */}
      <section className="hero" id="home">
        <div className="aurora aurora-a" aria-hidden="true" />
        <div className="aurora aurora-b" aria-hidden="true" />
        <div className="aurora aurora-c" aria-hidden="true" />

        {/* the brand logo as a quiet watermark — strength set in Admin → Appearance */}
        <div
          className="hero-logo-bg"
          aria-hidden="true"
          style={{
            opacity: Math.min(100, Math.max(0, heroLogo)) / 100,
            ...(heroLogoUrl ? { backgroundImage: `url(${heroLogoUrl})` } : {}),
          }}
        />

        <div className="container">
          <span className="hero-badge">Sri Lanka&apos;s trusted trading community</span>

          <h1>
            Trade Smarter.
            <span className="accent">Grow Together.</span>
          </h1>

          <p>
            CeylonTraders brings together Forex and Crypto traders around Exness, Neex, Binance,
            Mexc and Weex — with quality signals, direct support and a members-only group.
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
                <b>Exness · Neex · Binance · Mexc · Weex</b>
              </div>
            </div>
          </div>

          <div className="hero-stats">
            <div className="stat-card">
              <b>1000+</b>
              <span>Members</span>
            </div>
            <div className="stat-card">
              <b>5</b>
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

      {/* ============ live market tape: the band between the white
                       section above and the black platforms section ============ */}
      <div className="tape-band">
        <MarketTape />
      </div>

      {/* ===================== PLATFORMS (dark) ===================== */}
      <section className="section section-dark" id="platforms">

        <div className="container">
          <Reveal>
            <div className="section-head">
              <SectionBar label="Platforms" meta="Exness · Neex · Binance · Mexc · Weex" />
              <h2 className="section-title">
                Five platforms.
                <span className="accent"> One community.</span>
              </h2>
              <p className="section-sub">
                Trade on the platform that suits you. Every member is verified, so the group stays
                clean and the quality holds.
              </p>
            </div>
          </Reveal>

          <div className="grid-5">
            {PLATFORMS.map((p, i) => (
              <Reveal key={p.name} delay={i * 60}>
                <div className="card platform-card">
                  <div className="platform-logo">
                    <img src={p.logo} alt={`${p.name} logo`} loading="lazy" />
                  </div>
                  <h3>{p.name}</h3>
                  <p>{p.desc}</p>
                  <span className="tag">{p.tag}</span>
                  <div className="card-cta">
                    <a
                      className="btn btn-glass btn-sm"
                      href={p.url}
                      target="_blank"
                      rel="noreferrer noopener"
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
      <section className="section section-soft tint-teal" id="why">
        <div className="container">
          <Reveal>
            <div className="section-head">
              <SectionBar label="Why us" meta="Verified members · Real support" />
              <h2 className="section-title">Why CeylonTraders.</h2>
              <p className="section-sub">
                A community built on verification, not volume. Here is what makes the difference.
              </p>
            </div>
          </Reveal>

          <div className="why-grid">
            {FEATURES.map((f, i) => (
              <Reveal key={f.title} delay={i * 60}>
                <article className="why-card">
                  <span className="why-glow" aria-hidden="true" />
                  <span className="why-icon is-image">
                    <SiteImage slot={f.icon} alt="" />
                  </span>
                  <h3>{f.title}</h3>
                  <p>{f.desc}</p>
                  <span className="why-line" aria-hidden="true" />
                </article>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      <div className="glass-rule" aria-hidden="true" />

      {/* ===================== HOW IT WORKS ===================== */}
      <section className="section tint-mint">
        <div className="container">
          <Reveal>
            <div className="section-head">
              <SectionBar label="How it works" meta="Under five minutes" />
              <h2 className="section-title">Three steps in.</h2>
              <p className="section-sub">From the homepage to the private group.</p>
            </div>
          </Reveal>

          <div className="steps-grid">
            <Reveal delay={0}>
              <article className="step-card">
                <span className="step-badge">01</span>
                <h3>Create your account</h3>
                <p>
                  Tap Register, choose New Member or Existing Member, and fill in your details. It
                  is completely free.
                </p>
                <span className="step-ghost" aria-hidden="true">
                  1
                </span>
              </article>
            </Reveal>
            <Reveal delay={90}>
              <article className="step-card is-active">
                <span className="step-badge">02</span>
                <h3>Verify your platform ID</h3>
                <p>
                  Open an account on Exness, Neex, Binance, Mexc or Weex and submit your ID.
                  Existing members are approved by our admin.
                </p>
                <span className="step-ghost" aria-hidden="true">
                  2
                </span>
              </article>
            </Reveal>
            <Reveal delay={180}>
              <article className="step-card">
                <span className="step-badge">03</span>
                <h3>Join the group</h3>
                <p>
                  Sign in to reach the members area — daily signals, direct support and a community
                  that trades seriously.
                </p>
                <span className="step-ghost" aria-hidden="true">
                  3
                </span>
              </article>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ===================== ACCOUNT CREATION GUIDANCE ===================== */}
      <div className="glass-rule" aria-hidden="true" />

      <section className="section guide-section tint-sky" id="guides">
        <div className="container">
          <Reveal>
            <div className="section-head">
              <SectionBar
                label="Account creation guidance"
                meta={guides.length ? `${guides.length} video${guides.length > 1 ? 's' : ''}` : 'Step by step'}
              />
              <h2 className="section-title">Open your account, with us.</h2>
              <p className="section-sub">
                A short walkthrough for each of the five platforms we support. Tap a thumbnail,
                then tap the YouTube button to watch.
              </p>
            </div>
          </Reveal>

          {guides.length === 0 ? (
            <Reveal>
              <div className="guide-empty">
                <span className="guide-empty-icon" aria-hidden="true">
                  <YouTubeIcon />
                </span>
                <b>Guides are being recorded.</b>
                <p>
                  Walkthroughs for Exness, Neex, Binance, Mexc and Weex will appear here. In the
                  meantime, our team will happily set you up on WhatsApp.
                </p>
                <div className="guide-platform-row">
                  {PLATFORMS.map((p) => (
                    <span className="guide-platform-chip" key={p.name}>
                      {p.name}
                    </span>
                  ))}
                </div>
              </div>
            </Reveal>
          ) : (
            <div className="guide-grid">
              {guides.map((g, i) => (
                <Reveal key={g.id} delay={i * 70}>
                  <article
                    className={`guide-card${armedGuide === g.id ? ' is-armed' : ''}`}
                    onMouseLeave={() => setArmedGuide((cur) => (cur === g.id ? null : cur))}
                  >
                    <div className="guide-media">
                    <button
                      type="button"
                      className="guide-thumb"
                      onClick={() => setArmedGuide((cur) => (cur === g.id ? null : g.id))}
                      aria-label={`${g.title || g.platform} — open the YouTube button`}
                      aria-expanded={armedGuide === g.id}
                    >
                      {g.thumbnail ? (
                        <img src={g.thumbnail} alt="" loading="lazy" />
                      ) : (
                        <span className="guide-thumb-fallback">{g.platform}</span>
                      )}
                      <span className="guide-shade" aria-hidden="true" />
                      <span className="guide-play" aria-hidden="true" />
                      <span className="guide-yt" aria-hidden="true">
                        <YouTubeIcon />
                      </span>
                      <span className="guide-hint">
                        {armedGuide === g.id ? 'Tap to watch' : 'Tap to open'}
                      </span>
                    </button>

                    {/* the YouTube app button slides in once the thumbnail is tapped */}
                    <button
                      type="button"
                      className="guide-open"
                      onClick={() => openGuide(g)}
                      tabIndex={armedGuide === g.id ? 0 : -1}
                      aria-hidden={armedGuide !== g.id}
                    >
                      <YouTubeIcon />
                      Watch on YouTube
                    </button>
                    </div>

                    <div className="guide-meta">
                      <span className="guide-platform">{g.platform}</span>
                      <h3>{g.title || `${g.platform} account setup`}</h3>
                    </div>

                  </article>
                </Reveal>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* ===================== FEEDBACK ===================== */}
      <section className="section section-soft tint-lilac" id="feedback">
        <div className="container">
          <Reveal>
            <div className="section-head">
              <SectionBar label="Feedback" meta="From verified existing members" />
              <h2 className="section-title">In their words.</h2>
              <p className="section-sub">
                Every review below comes from a verified member account. Anyone can read them —
                only existing members can post.
              </p>
            </div>
          </Reveal>

          {feedbacks.length === 0 && (
            <Reveal>
              <div className="fb-empty">
                <b>No feedback published yet.</b>
                <p>
                  Reviews appear here once an admin publishes them. Existing members can leave
                  feedback from their dashboard.
                </p>
              </div>
            </Reveal>
          )}

          <div className="fb-grid">
            {feedbacks.slice(0, 6).map((f, i) => (
              <Reveal key={f.id || i} delay={i * 60}>
                <article className="fb-card">
                  <span className="fb-quote" aria-hidden="true">
                    &ldquo;
                  </span>
                  <div className="fb-stars" aria-label={`${f.rating} out of 5`}>
                    {'★'.repeat(f.rating)}
                    <span>{'★'.repeat(5 - f.rating)}</span>
                  </div>
                  <p className="fb-text">{f.message}</p>
                  <div className="fb-who">
                    <span className="fb-avatar">
                      {f.avatar ? (
                        <img src={f.avatar} alt="" />
                      ) : (
                        String(f.name || 'M')
                        .trim()
                        .split(/\s+/)
                        .slice(0, 2)
                          .map((w) => w[0])
                          .join('')
                          .toUpperCase()
                      )}
                    </span>
                    <span className="fb-meta">
                      <b>{f.name}</b>
                      <em>
                        <i /> Verified member
                      </em>
                    </span>
                  </div>
                </article>
              </Reveal>
            ))}
          </div>

          <Reveal>
            <div className="card" style={{ marginTop: 24 }}>
              {canLeaveFeedback ? (
                <>
                  <h3>Share your experience</h3>
                  <p style={{ marginBottom: 22 }}>
                    Signed in as <b style={{ color: 'var(--ink)' }}>{member.name}</b> — your feedback
                    will be published on this page.
                  </p>

                  {fbError && <div className="form-error">{fbError}</div>}
                  {fbMsg && <div className="form-success">{fbMsg}</div>}

                  <form onSubmit={submitFeedback}>
                    <div className="form-group">
                      <label>Rating</label>
                      <div className="rating-row" role="radiogroup" aria-label="Rating">
                        {[1, 2, 3, 4, 5].map((n) => (
                          <button
                            key={n}
                            type="button"
                            role="radio"
                            aria-checked={fbForm.rating === n}
                            aria-label={`${n} star${n > 1 ? 's' : ''}`}
                            className={n <= fbForm.rating ? 'is-on' : ''}
                            onClick={() => setFbForm({ ...fbForm, rating: n })}
                          >
                            ★
                          </button>
                        ))}
                        <em className="rating-hint">
                          {['', 'Poor', 'Fair', 'Good', 'Very good', 'Excellent'][fbForm.rating]}
                        </em>
                      </div>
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
                    <button className="btn btn-primary btn-block" disabled={fbLoading}>
                      {fbLoading ? <span className="spinner" /> : 'Submit feedback'}
                    </button>
                  </form>
                </>
              ) : (
                <div className="feedback-locked">
                  <div className="fl-icon">◆</div>
                  <h3>Feedback is for existing members</h3>
                  <p>
                    {member
                      ? 'Your account is registered as a new member. Feedback can only be submitted from an existing member account with a verified platform ID.'
                      : 'Sign in with your existing member account to share your experience. Reading feedback is open to everyone.'}
                  </p>
                  <div className="fl-actions">
                    {member ? (
                      <Link className="btn btn-glass btn-sm" href="/contact">
                        Contact us
                      </Link>
                    ) : (
                      <>
                        <button
                          className="btn btn-primary btn-sm"
                          onClick={() => openAuth('signin')}
                        >
                          Sign In
                        </button>
                        <button
                          className="btn btn-glass btn-sm"
                          onClick={() => openAuth('register')}
                        >
                          Register
                        </button>
                      </>
                    )}
                  </div>
                </div>
              )}
            </div>
          </Reveal>
        </div>
      </section>

      <div className="glass-rule" aria-hidden="true" />

      {/* ===================== FAQ ===================== */}
      <section className="section tint-sand" id="faq">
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

          </Reveal>
        </div>
      </section>

      <Footer />
      <AuthModal open={authOpen} initialMode={authMode} onClose={() => setAuthOpen(false)} />
      <LiveChat />
    </>
  );
}
