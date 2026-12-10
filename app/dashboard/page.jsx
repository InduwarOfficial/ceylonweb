'use client';
import Logo from '../../components/Logo';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { SocialRow, SOCIALS, WhatsAppIcon, TelegramIcon } from '../../components/SocialIcons';
import SectionBar from '../../components/SectionBar';
import EventPhotos from '../../components/EventPhotos';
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

// 1994-01-05 -> 05 Jan 1994, and anything odd is shown as it came
function niceDate(value) {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });
}

const META_ICONS = {
  email: 'M3 6h18v12H3zM3.4 6.6 12 13l8.6-6.4',
  phone:
    'M7.5 3.5h3l1.2 3.4-2 1.4a10.5 10.5 0 0 0 6 6l1.4-2 3.4 1.2v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 5.5 5.7a2 2 0 0 1 2-2.2Z',
  city: 'M12 21s6.5-5.4 6.5-10.2A6.5 6.5 0 0 0 5.5 10.8C5.5 15.6 12 21 12 21Zm0-8.1a2.6 2.6 0 1 0 0-5.2 2.6 2.6 0 0 0 0 5.2Z',
  birthday:
    'M4 20.5h16M5.5 20.5v-6.2h13v6.2M7.4 14.3v-2.1m4.6 2.1v-2.1m4.6 2.1v-2.1M12 4.4c.9-1.2 2.6-1 2.6.5 0 1.4-2.6 3-2.6 3s-2.6-1.6-2.6-3c0-1.5 1.7-1.7 2.6-.5Z',
  platform: 'M12 3.5 20.5 8 12 12.5 3.5 8 12 3.5Zm8.5 8L12 16l-8.5-4.5M20.5 15.5 12 20l-8.5-4.5',
  id: 'M4 7h16v10H4zM8 12h5m-5 3h8',
};

function MetaIcon({ name }) {
  return (
    <span className="dash-meta-ico" aria-hidden="true">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d={META_ICONS[name]} />
      </svg>
    </span>
  );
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

export default function DashboardPage() {
  const router = useRouter();
  const [member, setMember] = useState(null);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [pw, setPw] = useState({ current: '', next: '', confirm: '' });
  const [pwShow, setPwShow] = useState({ current: false, next: false, confirm: false });
  const [pwBusy, setPwBusy] = useState(false);
  const [pwMsg, setPwMsg] = useState('');
  const [pwErr, setPwErr] = useState('');
  const [photoMsg, setPhotoMsg] = useState('');
  const [loading, setLoading] = useState(true);

  /* ---- lessons + PDF library: the counts for the header pills ---- */
  const [lessons, setLessons] = useState([]);
  const [pdfs, setPdfs] = useState([]);
  // only a library that really has handouts can light the badge up
  const newPdfCount = pdfs.filter((p) => p && p.is_new).length;
  const [events, setEvents] = useState([]);
  // ROUND 53 — email verification
  const [verify, setVerify] = useState({ checked: false, verified: true, enabled: true, email: '' });
  const [verifyCode, setVerifyCode] = useState('');
  const [verifyBusy, setVerifyBusy] = useState('');
  const [verifyNote, setVerifyNote] = useState({ type: '', text: '' });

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

  async function sendVerifyCode() {
    setVerifyBusy('send');
    setVerifyNote({ type: '', text: '' });
    try {
      const res = await fetch('/api/member/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setVerifyNote({
          type: 'error',
          text:
            data.email_failed
              ? `${data.error} Ask the admin to press Send test in Admin → Email, then try again.`
              : data.error || 'Could not send the code.',
        });
        return;
      }
      setVerifyNote({ type: 'ok', text: data.message || 'Code sent — check your inbox.' });
    } catch {
      setVerifyNote({ type: 'error', text: 'Could not send the code.' });
    } finally {
      setVerifyBusy('');
    }
  }

  async function checkVerifyCode(e) {
    e?.preventDefault?.();
    const code = verifyCode.replace(/\D/g, '').slice(0, 6);
    if (code.length !== 6) {
      setVerifyNote({ type: 'error', text: 'Type all 6 digits of the code.' });
      return;
    }
    setVerifyBusy('check');
    setVerifyNote({ type: '', text: '' });
    try {
      const res = await fetch('/api/member/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'check', code }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setVerifyNote({ type: 'error', text: data.error || 'That code is not right.' });
        return;
      }
      setVerify((v) => ({ ...v, verified: true }));
      setVerifyNote({ type: 'ok', text: data.message || 'Email verified.' });
      setVerifyCode('');
      // ROUND 60 — the two libraries were empty, so reload them now
      fetch('/api/pdfs')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => setPdfs(d?.pdfs || []))
        .catch(() => {});
      fetch('/api/lessons')
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => setLessons(d?.lessons || []))
        .catch(() => {});
    } catch {
      setVerifyNote({ type: 'error', text: 'Could not verify right now.' });
    } finally {
      setVerifyBusy('');
    }
  }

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

    fetch('/api/events')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setEvents(d?.events || []))
      .catch(() => {});

    fetch('/api/member/verify')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        setVerify({
          checked: true,
          verified: !!d.verified,
          enabled: d.enabled !== false,
          email: d.email || '',
          minutes: d.minutes || 30,
        });
      })
      .catch(() => setVerify((v) => ({ ...v, checked: true })));
    fetch('/api/lessons')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setLessons(d?.lessons || []))
      .catch(() => {});
  }, [member]);

  /* ---- change the member's own password ---- */
  const pwScore = (() => {
    const v = pw.next;
    if (!v) return 0;
    let score = 0;
    if (v.length >= 6) score++;
    if (v.length >= 10) score++;
    if (/[^a-zA-Z0-9]/.test(v) || /[A-Z]/.test(v)) score++;
    if (/[0-9]/.test(v) && /[^a-zA-Z0-9]/.test(v) && v.length >= 12) score++;
    return Math.min(4, score);
  })();
  const pwSame = !!pw.confirm && pw.confirm === pw.next;

  async function changePassword(e) {
    e.preventDefault();
    setPwErr('');
    setPwMsg('');
    setPwBusy(true);
    try {
      const res = await fetch('/api/member/password', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          current_password: pw.current,
          new_password: pw.next,
          confirm_password: pw.confirm,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPwErr(data.error || 'Could not change the password.');
        return;
      }
      setPw({ current: '', next: '', confirm: '' });
      setPwMsg(data.message || 'Password changed.');
    } catch {
      setPwErr('Could not change the password. Check your connection and try again.');
    } finally {
      setPwBusy(false);
    }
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
  // ROUND 60 — lessons + PDFs stay locked until the email is confirmed
  const gateLocked = verify.checked && verify.enabled && !verify.verified;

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
              <div className="dash-bar-links">
                <Link href="/analysis" className="btn-signout dash-ghost">
                  <span>Analysis</span>
                </Link>
                <Link href="/lessons" className="btn-signout dash-ghost dash-ghost-lessons">
                  <span>Lessons</span>
                  {lessons.length > 0 && <i className="dash-ghost-count">{lessons.length}</i>}
                </Link>
                <Link href="/pdfs" className="btn-signout dash-ghost dash-ghost-pdfs">
                  <span>PDF</span>
                  {newPdfCount > 0 && <i className="dash-ghost-count">{newPdfCount}</i>}
                </Link>
                <Link href="/" className="btn-signout dash-ghost">
                  <span>View site</span>
                </Link>
              </div>
              <span className="dash-who">
                <span className="dash-who-avatar">
                  {member.avatar ? (
                    <img src={member.avatar} alt="" decoding="async" />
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
          <span className="dash-hero-rim" aria-hidden="true" />

          <div className="dash-hero-head">
            <span className="dash-hero-mark">
              {member.avatar ? <img src={member.avatar} alt="" /> : 'CT'}
            </span>
            <span className="dash-hero-head-text">
              <small>Members area</small>
              <b>CeylonTraders account</b>
            </span>
            <span className={`dash-hero-state ${approved ? 'is-ok' : 'is-wait'}`}>
              <i />
              {approved ? 'Account approved' : 'Awaiting approval'}
            </span>
          </div>

          <div className="dash-hero-top">
            <span className={`dash-avatar${photoBusy ? ' is-busy' : ''}`}>
              {member.avatar ? (
                <img src={member.avatar} alt="Your profile picture" decoding="async" />
              ) : (
                initials(member.name)
              )}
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
              </div>
            </div>
          </div>

          <div className="dash-meta">
            <div className="dash-meta-item">
              <MetaIcon name="email" />
              <span>
                <small>Email</small>
                <b>{member.email}</b>
              </span>
            </div>
            <div className="dash-meta-item">
              <MetaIcon name="phone" />
              <span>
                <small>Phone</small>
                <b>{member.phone}</b>
              </span>
            </div>
            <div className="dash-meta-item">
              <MetaIcon name="city" />
              <span>
                <small>City</small>
                <b className="cap">{member.city}</b>
              </span>
            </div>
            {member.birthday && (
              <div className="dash-meta-item">
                <MetaIcon name="birthday" />
                <span>
                  <small>Birthday</small>
                  <b>{niceDate(member.birthday)}</b>
                </span>
              </div>
            )}
            {member.platform && (
              <div className="dash-meta-item">
                <MetaIcon name="platform" />
                <span>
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
                </span>
              </div>
            )}
            {member.platform_id && (
              <div className="dash-meta-item">
                <MetaIcon name="id" />
                <span>
                  <small>Platform ID</small>
                  <b className="dash-mono">{member.platform_id}</b>
                </span>
              </div>
            )}
          </div>
        </section>

        {/* ---------- ROUND 60: the library needs a confirmed email ---------- */}
        {gateLocked && (
          <section className="dash-gate" aria-live="polite">
            <span className="dash-gate-icon" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
                <path d="M8.5 10.5V8a3.5 3.5 0 1 1 7 0v2.5" />
              </svg>
            </span>
            <div className="dash-gate-copy">
              <b>Lessons and PDFs are locked</b>
              <em>
                Confirm <strong>{verify.email || member.email}</strong> with the 6 digit code —
                then both libraries open for you.
              </em>
            </div>
            <a className="btn btn-primary btn-sm" href="#verify">
              Confirm email
            </a>
          </section>
        )}

        {/* ---------- quick links ---------- */}
        <section className="dash-quick" aria-label="Your library">
          <Link className={`dash-quick-tile${gateLocked ? ' is-gated' : ''}`} href={gateLocked ? '#verify' : '/lessons'}>
            <span className="dash-quick-icon is-lessons" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5Z" />
                <path d="M7.5 7h8M7.5 10.5h6" />
              </svg>
            </span>
            <span className="dash-quick-copy">
              <small>Learn</small>
              <b>Lessons</b>
              <em>
                {gateLocked
                  ? 'Confirm email to unlock'
                  : lessons.length
                  ? `${lessons.length} video${lessons.length === 1 ? '' : 's'}`
                  : 'Open the library'}
              </em>
            </span>
            <svg className="dash-quick-go" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M5.5 10.5 10.5 5.5M6.6 5.5h3.9v3.9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>

          <Link className={`dash-quick-tile${gateLocked ? ' is-gated' : ''}`} href={gateLocked ? '#verify' : '/pdfs'}>
            <span className="dash-quick-icon is-pdfs" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M7 3h7l4 4v14H7V3Z" />
                <path d="M14 3v4h4M9.6 12.6h4.8M9.6 15.8h3.2" />
              </svg>
            </span>
            <span className="dash-quick-copy">
              <small>Read</small>
              <b>PDF library</b>
              <em>
                {gateLocked
                  ? 'Confirm email to unlock'
                  : newPdfCount > 0
                  ? `${newPdfCount} new handout${newPdfCount === 1 ? '' : 's'}`
                  : 'Up to date'}
              </em>
            </span>
            {newPdfCount > 0 && <span className="dash-quick-dot">{newPdfCount}</span>}
            <svg className="dash-quick-go" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M5.5 10.5 10.5 5.5M6.6 5.5h3.9v3.9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>

          <Link className="dash-quick-tile" href="#events">
            <span className="dash-quick-icon is-events" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5V19H4V6.5Z" />
                <path d="M4 10h16M8 3v4m8-4v4" />
              </svg>
            </span>
            <span className="dash-quick-copy">
              <small>Meet</small>
              <b>Events</b>
              <em>{events.length ? `${events.length} coming up` : 'Nothing yet'}</em>
            </span>
            <svg className="dash-quick-go" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M5.5 10.5 10.5 5.5M6.6 5.5h3.9v3.9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>

          <Link className="dash-quick-tile" href="/analysis">
            <span className="dash-quick-icon is-analysis" aria-hidden="true">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                <path d="M4 19V9m5 10V5m5 14v-7m5 7V3" />
              </svg>
            </span>
            <span className="dash-quick-copy">
              <small>Trade</small>
              <b>Analysis</b>
              <em>Today&apos;s ideas</em>
            </span>
            <svg className="dash-quick-go" viewBox="0 0 16 16" aria-hidden="true">
              <path d="M5.5 10.5 10.5 5.5M6.6 5.5h3.9v3.9" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </Link>
        </section>

        {/* ---------- ROUND 60: confirm the email right where the lock is ---------- */}
        {verify.checked && verify.enabled && !verify.verified && (
          <section className="dash-section" id="verify">
            <div className="dash-verify">
              <span className="dash-verify-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="3" y="5.5" width="18" height="13" rx="2.6" />
                  <path d="m4.6 8 7.4 5.2L19.4 8" />
                </svg>
              </span>
              <div className="dash-verify-copy">
                <b>Confirm your email address</b>
                <p>
                  We sent a 6 digit code to <strong>{verify.email || member.email}</strong>. Type it
                  below so we know the address is really yours.
                </p>

                <form className="dash-verify-form" onSubmit={checkVerifyCode}>
                  <input
                    className="dash-verify-code"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    maxLength={6}
                    placeholder="123456"
                    value={verifyCode}
                    onChange={(e) => setVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    aria-label="Verification code"
                  />
                  <button className="btn btn-primary btn-sm" disabled={!!verifyBusy}>
                    {verifyBusy === 'check' ? <span className="spinner" /> : 'Verify email'}
                  </button>
                  <button
                    type="button"
                    className="btn btn-glass btn-sm"
                    onClick={sendVerifyCode}
                    disabled={!!verifyBusy}
                  >
                    {verifyBusy === 'send' ? <span className="spinner" /> : 'Send a new code'}
                  </button>
                </form>

                {verifyNote.text && (
                  <p className={`dash-verify-note ${verifyNote.type === 'ok' ? 'is-ok' : 'is-bad'}`}>
                    {verifyNote.text}
                  </p>
                )}
              </div>
            </div>
          </section>
        )}

        {/* ---------- already verified: a quiet confirmation, not a prompt ---------- */}
        {verify.checked && verify.enabled && verify.verified && (
          <section className="dash-section" id="verify">
            <div className="dash-verify is-ok">
              <span className="dash-verify-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="9" />
                  <path d="m8 12.4 2.6 2.6L16 9.6" />
                </svg>
              </span>
              <div className="dash-verify-copy">
                <b>Email verified</b>
                <p>
                  <strong>{verify.email || member.email}</strong> is confirmed — nothing else to do
                  here.
                </p>
              </div>
            </div>
          </section>
        )}

        {/* ---------- security: change your own password ---------- */}
        <section className="dash-section" id="security">
          <SectionBar label="Security" meta="Your password, your control" />
          <h2 className="dash-h2">Keep it safe.</h2>
          <p className="dash-sub">
            Change the password you sign in with whenever you like — members of every type can do it
            here. You will need your current password once; after that the new one works everywhere.
          </p>

          <div className="dash-pw">
            <div className="dash-pw-side">
              <span className="dash-pw-lock" aria-hidden="true">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
                  <path d="M8.5 10.5V8a3.5 3.5 0 1 1 7 0v2.5" />
                  <path d="M12 14.5v2" />
                </svg>
              </span>
              <b>Password tips</b>
              <ul className="dash-pw-tips">
                <li>Use at least 8 characters.</li>
                <li>Mix letters, numbers and a symbol.</li>
                <li>Never reuse your broker password here.</li>
                <li>Nothing else changes — your groups and ID stay as they are.</li>
              </ul>
              <span className="dash-pw-who">
                {member.member_type === 'new' ? 'New member' : 'Existing member'} · {member.email}
              </span>
            </div>

            <form className="dash-pw-form" onSubmit={changePassword}>
              <div className="dash-pw-field">
                <label htmlFor="pw-current">Current password</label>
                <div className={`dash-pw-input${pw.current ? ' has-value' : ''}`}>
                  <input
                    id="pw-current"
                    type={pwShow.current ? 'text' : 'password'}
                    value={pw.current}
                    onChange={(e) => setPw({ ...pw, current: e.target.value })}
                    placeholder="The password you use today"
                    autoComplete="current-password"
                  />
                  <button
                    type="button"
                    className="dash-pw-eye"
                    onClick={() => setPwShow({ ...pwShow, current: !pwShow.current })}
                    aria-label={pwShow.current ? 'Hide password' : 'Show password'}
                  >
                    {pwShow.current ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 3l18 18M10.6 10.7a2 2 0 0 0 2.8 2.8" />
                        <path d="M6.6 6.9C4.6 8.2 3 10.2 2.5 12c1.1 3.1 4.6 5.5 9.5 5.5 1.5 0 2.9-.3 4.1-.8M17.9 15c1.3-1 2.3-2.2 2.6-3-1.1-3.1-4.6-5.5-9.5-5.5-.6 0-1.2 0-1.7.1" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
                        <circle cx="12" cy="12" r="2.8" />
                      </svg>
                    )}
                  </button>
                </div>
              </div>

              <div className="dash-pw-field">
                <label htmlFor="pw-next">New password</label>
                <div className={`dash-pw-input${pw.next ? ' has-value' : ''}`}>
                  <input
                    id="pw-next"
                    type={pwShow.next ? 'text' : 'password'}
                    value={pw.next}
                    onChange={(e) => setPw({ ...pw, next: e.target.value })}
                    placeholder="At least 6 characters"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="dash-pw-eye"
                    onClick={() => setPwShow({ ...pwShow, next: !pwShow.next })}
                    aria-label={pwShow.next ? 'Hide password' : 'Show password'}
                  >
                    {pwShow.next ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 3l18 18M10.6 10.7a2 2 0 0 0 2.8 2.8" />
                        <path d="M6.6 6.9C4.6 8.2 3 10.2 2.5 12c1.1 3.1 4.6 5.5 9.5 5.5 1.5 0 2.9-.3 4.1-.8M17.9 15c1.3-1 2.3-2.2 2.6-3-1.1-3.1-4.6-5.5-9.5-5.5-.6 0-1.2 0-1.7.1" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
                        <circle cx="12" cy="12" r="2.8" />
                      </svg>
                    )}
                  </button>
                </div>
                <div className={`dash-pw-meter s-${pwScore}`} aria-hidden="true">
                  {[1, 2, 3, 4].map((i) => (
                    <i key={i} className={pwScore >= i ? 'is-on' : ''} />
                  ))}
                </div>
                <span className="dash-pw-hint">
                  {pw.next
                    ? ['Too short', 'Weak', 'Okay', 'Good', 'Strong'][pwScore]
                    : 'Six characters minimum — longer is better.'}
                </span>
              </div>

              <div className="dash-pw-field">
                <label htmlFor="pw-confirm">Confirm new password</label>
                <div className={`dash-pw-input${pw.confirm ? ' has-value' : ''}${pw.confirm ? (pwSame ? ' is-ok' : ' is-bad') : ''}`}>
                  <input
                    id="pw-confirm"
                    type={pwShow.confirm ? 'text' : 'password'}
                    value={pw.confirm}
                    onChange={(e) => setPw({ ...pw, confirm: e.target.value })}
                    placeholder="Type the new password again"
                    autoComplete="new-password"
                  />
                  <button
                    type="button"
                    className="dash-pw-eye"
                    onClick={() => setPwShow({ ...pwShow, confirm: !pwShow.confirm })}
                    aria-label={pwShow.confirm ? 'Hide password' : 'Show password'}
                  >
                    {pwShow.confirm ? (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M3 3l18 18M10.6 10.7a2 2 0 0 0 2.8 2.8" />
                        <path d="M6.6 6.9C4.6 8.2 3 10.2 2.5 12c1.1 3.1 4.6 5.5 9.5 5.5 1.5 0 2.9-.3 4.1-.8M17.9 15c1.3-1 2.3-2.2 2.6-3-1.1-3.1-4.6-5.5-9.5-5.5-.6 0-1.2 0-1.7.1" />
                      </svg>
                    ) : (
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12Z" />
                        <circle cx="12" cy="12" r="2.8" />
                      </svg>
                    )}
                  </button>
                </div>
                {pw.confirm && (
                  <span className={`dash-pw-hint${pwSame ? ' is-ok' : ' is-bad'}`}>
                    {pwSame ? 'Passwords match' : 'Passwords do not match yet'}
                  </span>
                )}
              </div>

              {pwErr && <div className="dash-pw-alert is-bad">{pwErr}</div>}
              {pwMsg && <div className="dash-pw-alert is-ok">{pwMsg}</div>}

              <div className="dash-pw-actions">
                <button className="btn btn-primary btn-sm" disabled={pwBusy}>
                  {pwBusy ? <span className="spinner" /> : 'Change password'}
                </button>
                <button
                  type="button"
                  className="btn btn-glass btn-sm"
                  onClick={() => {
                    setPw({ current: '', next: '', confirm: '' });
                    setPwErr('');
                    setPwMsg('');
                  }}
                >
                  Clear
                </button>
              </div>
            </form>
          </div>
        </section>

        {/* ---------- events ---------- */}
        <section className="dash-section" id="events">
          <SectionBar
            label="Events"
            meta={
              events.length
                ? `${events.length} ${events.length === 1 ? 'event' : 'events'} coming up`
                : 'Live sessions and meet-ups'
            }
          />
          <h2 className="dash-h2">Come together.</h2>
          <p className="dash-sub">
            Webinars, live market sessions and meet-ups from our team. Everything you see here is
            also on the home page.
          </p>

          {events.length === 0 ? (
            <div className="ev-empty ev-empty-dash">
              <span className="ev-empty-icon" aria-hidden="true">
                <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 6.5A1.5 1.5 0 0 1 5.5 5h13A1.5 1.5 0 0 1 20 6.5V19H4V6.5Z" />
                  <path d="M4 10h16M8 3v4m8-4v4" />
                </svg>
              </span>
              <b>No events scheduled right now.</b>
              <p>New sessions are announced here — check back soon.</p>
            </div>
          ) : (
            <div className="ev-grid ev-grid-dash">
              {events.map((ev, i) => {
                const when = ev.event_date ? new Date(ev.event_date) : null;
                const valid = when && !Number.isNaN(when.getTime());
                return (
                  <article className="ev-card" key={ev.id} style={{ animationDelay: `${i * 70}ms` }}>
                    <span className="ev-card-glow" aria-hidden="true" />
                    <div className="ev-when">
                      <b>{valid ? when.toLocaleDateString(undefined, { day: '2-digit' }) : '—'}</b>
                      <em>{valid ? when.toLocaleDateString(undefined, { month: 'short' }) : 'TBA'}</em>
                    </div>
                    <div className="ev-body">
                      <b className="ev-title">{ev.title}</b>
                      {ev.description && <p className="ev-desc">{ev.description}</p>}
                      <div className="ev-meta">
                        <span>
                          {valid
                            ? when.toLocaleString(undefined, { hour: 'numeric', minute: '2-digit' })
                            : 'Time to be announced'}
                        </span>
                        {ev.location && <span className="ev-meta-dot">{ev.location}</span>}
                      </div>
                    </div>
                    {ev.link && (
                      <a className="ev-join" href={ev.link} target="_blank" rel="noreferrer noopener">
                        Join
                        <svg viewBox="0 0 16 16" aria-hidden="true">
                          <path
                            d="M3 8h9.2M8.6 4.2 12.6 8l-4 3.8"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.6"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      </a>
                    )}
                    {ev.photos?.length > 0 && <EventPhotos photos={ev.photos} />}
                  </article>
                );
              })}
            </div>
          )}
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
                  <img src={p.logo} alt="" loading="lazy" decoding="async" />
                </span>
                {p.name}
              </a>
            ))}
          </div>
        </section>
      </div>

    </div>
  );
}
