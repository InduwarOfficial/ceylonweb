'use client';
import Logo from '../../components/Logo';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { SocialRow, SOCIALS, WhatsAppIcon, TelegramIcon } from '../../components/SocialIcons';
import SectionBar from '../../components/SectionBar';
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
  const [photoMsg, setPhotoMsg] = useState('');
  const [loading, setLoading] = useState(true);

  /* ---- lessons + PDF library: the counts for the header pills ---- */
  const [lessons, setLessons] = useState([]);
  const [pdfs, setPdfs] = useState([]);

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
    fetch('/api/lessons')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => setLessons(d?.lessons || []))
      .catch(() => {});
  }, [member]);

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
              <Link href="/analysis" className="btn-signout dash-ghost">
                <span>Analysis</span>
              </Link>
              <Link href="/lessons" className="btn-signout dash-ghost dash-ghost-lessons">
                <span>Lessons</span>
                {lessons.length > 0 && <i className="dash-ghost-count">{lessons.length}</i>}
              </Link>
              <Link href="/pdfs" className="btn-signout dash-ghost dash-ghost-pdfs">
                <span>PDFs</span>
                {pdfs.length > 0 && <i className="dash-ghost-count">{pdfs.length}</i>}
              </Link>
              <Link href="/" className="btn-signout dash-ghost">
                <span>View site</span>
              </Link>
              <span className="dash-who">
                <span className="dash-who-avatar">
                  {member.avatar ? (
                    <img src={member.avatar} alt="" />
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

          <div className="dash-hero-top">
            <span className={`dash-avatar${photoBusy ? ' is-busy' : ''}`}>
              {member.avatar ? <img src={member.avatar} alt="Your profile picture" /> : initials(member.name)}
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
                <span className={`tag-status ${approved ? 'is-ok' : 'is-wait'}`}>
                  <i />
                  {approved ? 'Verified' : 'Pending approval'}
                </span>
              </div>
            </div>
          </div>

          <div className="dash-meta">
            <div className="dash-meta-item">
              <small>Email</small>
              <b>{member.email}</b>
            </div>
            <div className="dash-meta-item">
              <small>Phone</small>
              <b>{member.phone}</b>
            </div>
            <div className="dash-meta-item">
              <small>City</small>
              <b className="cap">{member.city}</b>
            </div>
            <div className="dash-meta-item">
              <small>Birthday</small>
              <b>{member.birthday}</b>
            </div>
            {member.platform && (
              <div className="dash-meta-item">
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
              </div>
            )}
            {member.platform_id && (
              <div className="dash-meta-item">
                <small>Platform ID</small>
                <b className="dash-mono">{member.platform_id}</b>
              </div>
            )}
          </div>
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
                  <img src={p.logo} alt="" />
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
