'use client';
import { useState } from 'react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import AuthModal from '../../components/AuthModal';
import LiveChat from '../../components/LiveChat';
import Reveal from '../../components/Reveal';
import { SocialRow, SOCIALS } from '../../components/SocialIcons';

export default function ContactPage() {
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('register');
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  function openAuth(mode) {
    setAuthMode(mode);
    setAuthOpen(true);
  }

  async function submit(e) {
    e.preventDefault();
    setMsg('');
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Message එක යවන්න බැරි වුණා.');
        return;
      }
      setMsg(data.message);
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch {
      setError('Network error එකක් වුණා.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Navbar onRegister={() => openAuth('register')} onSignIn={() => openAuth('signin')} />

      <section className="section" style={{ paddingTop: 150 }}>
        <div className="container">
          <Reveal>
            <h2 className="section-title">Contact <span className="gold-text">Us</span></h2>
            <p className="section-sub">අපිව සම්බන්ධ වෙන්න ඕන නම් මෙන්න විදිය. අපි ඉක්මනින්ම පිළිතුරු දෙන්නම්!</p>
          </Reveal>

          <div className="grid-2" style={{ alignItems: 'start' }}>
            <Reveal>
              <div>
                <div className="contact-info-card">
                  <div className="ci-icon">✈️</div>
                  <div>
                    <b>Telegram</b>
                    <a href={SOCIALS.telegram} target="_blank" rel="noreferrer" style={{ color: 'var(--gold-2)' }}>@CeylonTraders18</a>
                  </div>
                </div>
                <div className="contact-info-card">
                  <div className="ci-icon">📱</div>
                  <div>
                    <b>WhatsApp</b>
                    <span>
                      <a href={SOCIALS.whatsapp1} target="_blank" rel="noreferrer" style={{ color: 'var(--gold-2)' }}>+94 72 266 0999</a>
                      {'  •  '}
                      <a href={SOCIALS.whatsapp2} target="_blank" rel="noreferrer" style={{ color: 'var(--gold-2)' }}>+94 76 736 9158</a>
                    </span>
                  </div>
                </div>
                <div className="contact-info-card">
                  <div className="ci-icon">📧</div>
                  <div>
                    <b>Email</b>
                    <a href={SOCIALS.email} style={{ color: 'var(--gold-2)' }}>ceylontraders379@gmail.com</a>
                  </div>
                </div>
                <div className="contact-info-card">
                  <div className="ci-icon">🌐</div>
                  <div>
                    <b>Social Media</b>
                    <SocialRow />
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal>
              <div className="card">
                <h3 style={{ marginBottom: 18 }}>Message එකක් යවන්න ✍️</h3>
                {error && <div className="form-error">{error}</div>}
                {msg && <div className="form-success">{msg}</div>}
                <form onSubmit={submit}>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Name</label>
                      <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required placeholder="ඔයාගේ නම" />
                    </div>
                    <div className="form-group">
                      <label>Email</label>
                      <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required placeholder="you@example.com" />
                    </div>
                  </div>
                  <div className="form-group">
                    <label>Subject</label>
                    <input value={form.subject} onChange={(e) => setForm({ ...form, subject: e.target.value })} placeholder="Subject එක (Optional)" />
                  </div>
                  <div className="form-group">
                    <label>Message</label>
                    <textarea rows={5} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} required placeholder="ඔයාගේ Message එක මෙතන ලියන්න..." />
                  </div>
                  <button className="btn btn-gold" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
                    {loading ? <span className="spinner" /> : 'Message එක යවන්න'}
                  </button>
                </form>
              </div>
            </Reveal>
          </div>
        </div>
      </section>

      <Footer />
      <AuthModal open={authOpen} initialMode={authMode} onClose={() => setAuthOpen(false)} />
      <LiveChat />
    </>
  );
}
