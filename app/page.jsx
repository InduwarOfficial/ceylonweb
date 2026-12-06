'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AuthModal from '../components/AuthModal';
import LiveChat from '../components/LiveChat';
import Reveal from '../components/Reveal';
import { SocialRow, SOCIALS } from '../components/SocialIcons';

const PLATFORMS = [
  { name: 'Exness', icon: 'E', desc: 'ලෝකයේ ජනප්‍රියම Forex Broker එකක්. අඩු Spread, වේගවත් Withdrawals.', url: 'https://www.exness.com', tag: 'Most Popular' },
  { name: 'Neex', icon: 'N', desc: 'විශ්වාසදායක Forex සහ CFD Trading Platform එකක්. හොඳ Leverage Options.', url: 'https://www.neex.com', tag: 'Recommended' },
  { name: 'Mexc', icon: 'M', desc: 'Crypto Trading වලට හොඳම Global Exchange එකක්. 1000+ Coins.', url: 'https://www.mexc.com', tag: 'Crypto King' },
  { name: 'Weex', icon: 'W', desc: 'අලුත් අයට ගොඩක් ගැලපෙන Simple සහ ආරක්ෂිත Trading Platform එකක්.', url: 'https://www.weex.com', tag: 'Beginner Friendly' },
];

const FEATURES = [
  { icon: '🎯', title: 'Quality Signals', desc: 'අපේ Expert Team එකෙන් දෙන විශ්වාසදායක Trading Signals. හැම Signal එකම Analysis කරලා.' },
  { icon: '👥', title: 'Private Group Access', desc: 'Register වුණ Members ලාට විතරක් අපේ Private VIP Group එකට එන්න පුළුවන්.' },
  { icon: '💰', title: 'Profit කරන Members ලා', desc: 'අපේ Community එකේ Members ලා හැමදාම Profit කරනවා. එයාලගේ Feedback බලන්න.' },
  { icon: '🛡️', title: 'Expert Support', desc: 'Trading වලදී ඕනෑම වෙලාවක අපේ Team එකෙන් Support ලැබෙනවා. WhatsApp / Telegram හරහා.' },
  { icon: '📚', title: 'Free Education', desc: 'Beginners ලාට Trading ඉගෙනගන්න ඕන හැමදේම අපේ Group එකේ Free දෙනවා.' },
  { icon: '⚡', title: 'Fast Response', desc: 'Live Chat, WhatsApp, Telegram හරහා ඉක්මනින්ම පිළිතුරු ලැබෙනවා.' },
];

const STATIC_FEEDBACKS = [
  { name: 'Kasun P.', rating: 5, message: 'CeylonTraders Group එකට Join වුණාට පස්සේ මගේ Trading එකම වෙනස් වුණා. Signals ගොඩක් Accurate!' },
  { name: 'Nimal S.', rating: 5, message: 'Support Team එක ඇත්තටම සුපිරි. ඕනෑම වෙලාවක උදව් කරනවා. Highly Recommended!' },
  { name: 'Sanduni K.', rating: 5, message: 'Beginner කෙනෙක් විදියට මට හැමදේම ඉගෙනගන්න පුළුවන් වුණා. Thank you CeylonTraders! 🙏' },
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
        setFbError(data.error || 'Feedback එක යවන්න බැරි වුණා.');
        return;
      }
      setFbMsg(data.message);
      setFbForm({ name: '', email: '', rating: 5, message: '' });
      // List එක Refresh කරන්න
      const list = await fetch('/api/feedback').then((r) => r.json());
      if (list.feedbacks?.length) setFeedbacks(list.feedbacks);
    } catch {
      setFbError('Network error එකක් වුණා.');
    }
  }

  return (
    <>
      <Navbar onRegister={() => openAuth('register')} onSignIn={() => openAuth('signin')} />

      {/* ================= HERO ================= */}
      <section className="hero" id="home">
        <div className="container">
          <span className="hero-badge">🇱🇰 Sri Lanka&apos;s Trusted Trading Community</span>
          <h1>
            Trade Smarter.<br />
            <span className="gold-text">Profit Together.</span>
          </h1>
          <p>
            CeylonTraders — Forex සහ Crypto Trading වලට කැමති අයට විශ්වාසදායක Community එකක්.
            Exness, Neex, Mexc, Weex Platforms හරහා Quality Signals, Expert Support සහ Profit කරන Members ලා.
          </p>
          <div className="hero-cta">
            <button className="btn btn-gold" onClick={() => openAuth('register')}>🚀 Register වෙන්න — Free</button>
            <button className="btn btn-glass" onClick={() => openAuth('signin')}>Sign In කරන්න</button>
          </div>

          <div className="hero-glass-row">
            <div className="glass-chip"><span className="dot" /><div><small>Live Signals</small><b>Daily Updates</b></div></div>
            <div className="glass-chip"><span className="dot" /><div><small>Expert Support</small><b>24/7 Available</b></div></div>
            <div className="glass-chip"><span className="dot" /><div><small>VIP Group</small><b>Members Only</b></div></div>
            <div className="glass-chip"><span className="dot" /><div><small>Platforms</small><b>Exness • Neex • Mexc • Weex</b></div></div>
          </div>

          <div className="hero-stats">
            <div className="stat-card"><b>1000+</b><span>Happy Members</span></div>
            <div className="stat-card"><b>4</b><span>Trading Platforms</span></div>
            <div className="stat-card"><b>24/7</b><span>Support</span></div>
            <div className="stat-card"><b>100%</b><span>Free to Join</span></div>
          </div>
        </div>
      </section>

      {/* ================= PLATFORMS ================= */}
      <section className="section" id="platforms">
        <div className="container">
          <Reveal>
            <h2 className="section-title">Our <span className="gold-text">Platforms</span></h2>
            <p className="section-sub">අපි වැඩ කරන ප්‍රධාන Trading Platforms 4ක්. ඔයා කැමති එකෙන් Join වුණාම අපේ VIP Group එකට එන්න පුළුවන්.</p>
          </Reveal>
          <div className="grid-4">
            {PLATFORMS.map((p) => (
              <Reveal key={p.name}>
                <div className="card platform-card">
                  <div className="platform-logo">{p.icon}</div>
                  <h3>{p.name}</h3>
                  <p>{p.desc}</p>
                  <span className="tag">{p.tag}</span>
                  <div style={{ marginTop: 18 }}>
                    <a className="btn btn-glass btn-sm" href={p.url} target="_blank" rel="noreferrer">Join {p.name} →</a>
                  </div>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ================= WHY US ================= */}
      <section className="section" id="why" style={{ paddingTop: 20 }}>
        <div className="container">
          <Reveal>
            <h2 className="section-title">Why <span className="gold-text">CeylonTraders?</span></h2>
            <p className="section-sub">ඇයි අපිව තෝරගන්න ඕන? මෙන්න හේතු ටික.</p>
          </Reveal>
          <div className="grid-3">
            {FEATURES.map((f) => (
              <Reveal key={f.title}>
                <div className="card">
                  <div className="card-icon">{f.icon}</div>
                  <h3>{f.title}</h3>
                  <p>{f.desc}</p>
                </div>
              </Reveal>
            ))}
          </div>
        </div>
      </section>

      {/* ================= HOW IT WORKS ================= */}
      <section className="section" style={{ paddingTop: 20 }}>
        <div className="container">
          <Reveal>
            <h2 className="section-title">How It <span className="gold-text">Works</span></h2>
            <p className="section-sub">පියවර 3කින් අපේ Community එකට Join වෙන්න.</p>
          </Reveal>
          <div className="grid-3">
            <Reveal>
              <div className="card">
                <div className="step-num">1</div>
                <h3>Register වෙන්න</h3>
                <p>Home Page එකේ Register Button එක ඔබලා New Member ද Existing Member ද කියලා තෝරලා විස්තර පුරවන්න. සම්පූර්ණයෙන්ම Free!</p>
              </div>
            </Reveal>
            <Reveal>
              <div className="card">
                <div className="step-num">2</div>
                <h3>Platform එකෙන් Join වෙන්න</h3>
                <p>Exness, Neex, Mexc, Weex වලින් එකකින් Account එකක් හදාගන්න. Existing Member කෙනෙක් නම් ඔබේ ID එක අපිට දෙන්න — Admin විසින් Approve කරයි.</p>
              </div>
            </Reveal>
            <Reveal>
              <div className="card">
                <div className="step-num">3</div>
                <h3>VIP Group එකට එන්න</h3>
                <p>Sign In කරාම අපේ Private Group එකට එන්න පුළුවන්. Daily Signals, Expert Support සහ Profit කරන Community එකක්!</p>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      {/* ================= FEEDBACK ================= */}
      <section className="section" id="feedback" style={{ paddingTop: 20 }}>
        <div className="container">
          <Reveal>
            <h2 className="section-title">Member <span className="gold-text">Feedback</span></h2>
            <p className="section-sub">අපේ Profit කරන Members ලා කියන දේවල්.</p>
          </Reveal>
          <div className="grid-3">
            {feedbacks.map((f, i) => (
              <Reveal key={f.id || i}>
                <div className="card feedback-card">
                  <div className="stars">{'★'.repeat(f.rating)}{'☆'.repeat(5 - f.rating)}</div>
                  <blockquote>“{f.message}”</blockquote>
                  <div className="who">— {f.name}</div>
                </div>
              </Reveal>
            ))}
          </div>

          <Reveal>
            <div className="card" style={{ marginTop: 36, maxWidth: 640, marginLeft: 'auto', marginRight: 'auto' }}>
              <h3 style={{ marginBottom: 6 }}>ඔයාගේ Feedback එක දාන්න ✍️</h3>
              <p style={{ color: 'var(--muted)', fontSize: '0.92rem', marginBottom: 20 }}>ඔයා CeylonTraders Member කෙනෙක්ද? ඔබේ අත්දැකීම අපිත් එක්ක බෙදාගන්න.</p>
              {fbError && <div className="form-error">{fbError}</div>}
              {fbMsg && <div className="form-success">{fbMsg}</div>}
              <form onSubmit={submitFeedback}>
                <div className="form-row">
                  <div className="form-group">
                    <label>Name</label>
                    <input value={fbForm.name} onChange={(e) => setFbForm({ ...fbForm, name: e.target.value })} required placeholder="ඔයාගේ නම" />
                  </div>
                  <div className="form-group">
                    <label>Email</label>
                    <input type="email" value={fbForm.email} onChange={(e) => setFbForm({ ...fbForm, email: e.target.value })} required placeholder="you@example.com" />
                  </div>
                </div>
                <div className="form-group">
                  <label>Rating</label>
                  <select value={fbForm.rating} onChange={(e) => setFbForm({ ...fbForm, rating: parseInt(e.target.value, 10) })}>
                    <option value={5}>★★★★★ (5)</option>
                    <option value={4}>★★★★☆ (4)</option>
                    <option value={3}>★★★☆☆ (3)</option>
                    <option value={2}>★★☆☆☆ (2)</option>
                    <option value={1}>★☆☆☆☆ (1)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Message</label>
                  <textarea rows={3} value={fbForm.message} onChange={(e) => setFbForm({ ...fbForm, message: e.target.value })} required placeholder="ඔයාගේ අත්දැකීම මෙතන ලියන්න..." />
                </div>
                <button className="btn btn-gold" style={{ width: '100%', justifyContent: 'center' }}>Feedback එක යවන්න</button>
              </form>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ================= FAQ ================= */}
      <section className="section" style={{ paddingTop: 20 }}>
        <div className="container" style={{ maxWidth: 820 }}>
          <Reveal>
            <h2 className="section-title">Frequently Asked <span className="gold-text">Questions</span></h2>
          </Reveal>
          <div style={{ marginTop: 40 }}>
            <Reveal><div className="faq-item"><h4>Join වෙන්න ගාස්තුවක් තියෙනවද?</h4><p>නැහැ! CeylonTraders Community එකට Join වෙන්න සම්පූර්ණයෙන්ම Free. Register වුණාම අපේ Group එකට එන්න පුළුවන්.</p></div></Reveal>
            <Reveal><div className="faq-item"><h4>මට තියෙන්නේ දැනටමත් Trading Account එකක්. මම කොහොමද Join වෙන්නේ?</h4><p>Existing Member විදියට Register වෙන්න. ඔබේ Platform එක (Exness / Neex / Mexc / Weex) සහ ID එක දාන්න. Admin විසින් Approve කරාම ඔයාට Sign In කරන්න පුළුවන්.</p></div></Reveal>
            <Reveal><div className="faq-item"><h4>Sign In කරද්දි “Id Not Approved By Admin” කියලා එන්නේ ඇයි?</h4><p>ඔයා දුන් ID එක තවම Admin විසින් Approve කරලා නැති නිසා. Admin ට Email එකක් යනවා, Approve කරාම ඔයාට Sign In කරන්න පුළුවන්. ඉක්මන් වෙන්න ඕන නම් අපිව WhatsApp එකෙන් අමතන්න.</p></div></Reveal>
            <Reveal><div className="faq-item"><h4>මම Beginner කෙනෙක්. මට පුළුවන්ද?</h4><p>අනිවාර්යයෙන්ම! අපේ Group එකේ Beginners ලාට Free Education දෙනවා. Expert Team එක හැම වෙලාවකම උදව් කරනවා.</p></div></Reveal>
          </div>
        </div>
      </section>

      {/* ================= CONTACT CTA ================= */}
      <section className="section" id="contact-cta" style={{ paddingTop: 20 }}>
        <div className="container">
          <Reveal>
            <div className="card" style={{ textAlign: 'center', padding: '56px 30px' }}>
              <h2 className="section-title" style={{ fontSize: 'clamp(1.7rem, 4vw, 2.4rem)' }}>Ready to Start <span className="gold-text">Trading?</span></h2>
              <p className="section-sub" style={{ marginBottom: 30 }}>අදම Register වුණාම අපේ VIP Group එකට එන්න පුළුවන්. ප්‍රමාද වෙන්න එපා!</p>
              <div style={{ display: 'flex', gap: 12, justifyContent: 'center', flexWrap: 'wrap', marginBottom: 26 }}>
                <button className="btn btn-gold" onClick={() => openAuth('register')}>🚀 Register වෙන්න</button>
                <Link className="btn btn-glass" href="/contact">Contact කරන්න</Link>
              </div>
              <div style={{ display: 'flex', justifyContent: 'center' }}>
                <SocialRow />
              </div>
              <p style={{ color: 'var(--muted)', marginTop: 22, fontSize: '0.92rem' }}>
                📱 WhatsApp: <a href={SOCIALS.whatsapp1} target="_blank" rel="noreferrer" style={{ color: 'var(--gold-2)' }}>+94 72 266 0999</a> / <a href={SOCIALS.whatsapp2} target="_blank" rel="noreferrer" style={{ color: 'var(--gold-2)' }}>+94 76 736 9158</a>
                {'  '}•{'  '}✈️ Telegram: <a href={SOCIALS.telegram} target="_blank" rel="noreferrer" style={{ color: 'var(--gold-2)' }}>@CeylonTraders18</a>
              </p>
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
