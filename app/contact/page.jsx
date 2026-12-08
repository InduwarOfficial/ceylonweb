'use client';
import { useState } from 'react';
import Navbar from '../../components/Navbar';
import Footer from '../../components/Footer';
import AuthModal from '../../components/AuthModal';
import LiveChat from '../../components/LiveChat';
import Reveal from '../../components/Reveal';
import SectionBar from '../../components/SectionBar';
import {
  SocialRow,
  SOCIALS,
  TelegramIcon,
  WhatsAppIcon,
  MailIcon,
  ShareIcon,
} from '../../components/SocialIcons';

export default function ContactPage() {
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('register');
  const [form, setForm] = useState({ name: '', email: '', subject: '', message: '' });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(null); // { name, mailed } once the message is away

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
        setError(data.error || 'We could not send your message.');
        return;
      }
      setMsg(data.message);
      setSent({ name: form.name.trim(), mailed: Boolean(data.mailed) });
      setForm({ name: '', email: '', subject: '', message: '' });
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <Navbar onRegister={() => openAuth('register')} onSignIn={() => openAuth('signin')} />

      <section className="section" style={{ paddingTop: 'calc(var(--nav-h) + 78px)' }}>
        <div className="container">
          <Reveal>
            <div className="section-head">
              <SectionBar label="Contact" meta="Telegram · WhatsApp · Email" />
              <h2 className="section-title">
                Contact.
              </h2>
              <p className="section-sub">
                Questions about a platform, your ID approval or the group? Reach us directly — we
                reply quickly.
              </p>
            </div>
          </Reveal>

          <div className="grid-2" style={{ alignItems: 'start', gap: 28 }}>
            <Reveal>
              <div>
                <div className="contact-info-card">
                  <div className="ci-icon is-telegram">
                    <TelegramIcon />
                  </div>
                  <div>
                    <b>Telegram</b>
                    <a href={SOCIALS.telegram} target="_blank" rel="noreferrer">
                      @CeylonTraders18
                    </a>
                  </div>
                </div>

                <div className="contact-info-card">
                  <div className="ci-icon is-whatsapp">
                    <WhatsAppIcon />
                  </div>
                  <div>
                    <b>WhatsApp</b>
                    <a href={SOCIALS.whatsappDirect} target="_blank" rel="noreferrer">
                      +94 72 266 0999
                    </a>
                    <a href={SOCIALS.whatsapp2} target="_blank" rel="noreferrer">
                      +94 76 736 9158
                    </a>
                  </div>
                </div>

                <div className="contact-info-card">
                  <div className="ci-icon is-mail">
                    <MailIcon />
                  </div>
                  <div>
                    <b>Email</b>
                    <a href={SOCIALS.email}>ceylontraders379@gmail.com</a>
                  </div>
                </div>

                <div className="contact-info-card">
                  <div className="ci-icon is-social">
                    <ShareIcon />
                  </div>
                  <div>
                    <b>Social</b>
                    <div style={{ marginTop: 6 }}>
                      <SocialRow />
                    </div>
                  </div>
                </div>
              </div>
            </Reveal>

            <Reveal delay={80}>
              <div className={`card${sent ? ' card-flat' : ''}`}>
                {!sent && (
                  <>
                    <h3 style={{ marginBottom: 6 }}>Send a message</h3>
                    <p style={{ marginBottom: 22 }}>
                      Fill in the form and our team will get back to you.
                    </p>
                  </>
                )}

                {error && <div className="form-error">{error}</div>}

                {sent ? (
                  <div className="sent-card" role="status" aria-live="polite">
                    <span className="sent-badge" aria-hidden="true">
                      <svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M4.5 12.6l4.6 4.6L19.6 6.8" />
                      </svg>
                    </span>

                    <div className="sent-copy">
                      <b>{sent.name ? `Thank you, ${sent.name}.` : 'Thank you.'}</b>
                      <p>
                        Your message has reached our team{sent.mailed ? ' and a copy is in our inbox' : ''}.
                        We usually reply within a few hours — often much sooner.
                      </p>
                      <span className="sent-meta">
                        <i aria-hidden="true" />
                        Keep an eye on your inbox, and check the spam folder just in case.
                      </span>
                    </div>

                    <button
                      type="button"
                      className="sent-again"
                      onClick={() => {
                        setSent(null);
                        setMsg('');
                      }}
                    >
                      Send another message
                    </button>
                  </div>
                ) : (
                  <form onSubmit={submit}>
                  <div className="form-row">
                    <div className="form-group">
                      <label>Name</label>
                      <input
                        value={form.name}
                        onChange={(e) => setForm({ ...form, name: e.target.value })}
                        required
                        placeholder="Your name"
                      />
                    </div>
                    <div className="form-group">
                      <label>Email</label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        required
                        placeholder="you@example.com"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Subject</label>
                    <input
                      value={form.subject}
                      onChange={(e) => setForm({ ...form, subject: e.target.value })}
                      placeholder="Optional"
                    />
                  </div>

                  <div className="form-group">
                    <label>Message</label>
                    <textarea
                      rows={5}
                      value={form.message}
                      onChange={(e) => setForm({ ...form, message: e.target.value })}
                      required
                      placeholder="How can we help?"
                    />
                  </div>

                  <button className="btn btn-primary btn-block" disabled={loading}>
                    {loading ? <span className="spinner" /> : 'Send message'}
                  </button>
                  </form>
                )}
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
