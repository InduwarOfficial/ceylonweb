'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { SocialRow, SOCIALS } from '../../components/SocialIcons';

const PLATFORM_LINKS = [
  { name: 'Exness', url: 'https://www.exness.com' },
  { name: 'Neex', url: 'https://www.neex.com' },
  { name: 'Binance', url: 'https://www.binance.com' },
  { name: 'Mexc', url: 'https://www.mexc.com' },
  { name: 'Weex', url: 'https://www.weex.com' },
];

export default function DashboardPage() {
  const router = useRouter();
  const [member, setMember] = useState(null);
  const [loading, setLoading] = useState(true);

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

  return (
    <div className="dashboard-wrap">
      <div className="container">
        <header className="navbar" style={{ position: 'sticky' }}>
          <Link href="/" className="logo">
            <span className="logo-mark">CT</span>
            <span>CeylonTraders</span>
          </Link>
          <div className="nav-actions">
            <span className="badge badge-outline">{member.name}</span>
            <button className="btn btn-glass btn-sm" onClick={logout}>
              Sign out
            </button>
          </div>
        </header>

        <div className="dash-card" style={{ marginTop: 24 }}>
          <h2>Welcome, {member.name}.</h2>
          <p style={{ color: 'var(--ink-3)', marginTop: 10, fontSize: 14, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
            <span className="badge badge-outline">
              {member.member_type === 'new' ? 'New member' : 'Existing member'}
            </span>
            <span
              className={`badge ${member.approval_status === 'approved' ? 'badge-green' : 'badge-outline'}`}
            >
              {member.approval_status === 'approved' ? 'Verified' : 'Pending approval'}
            </span>
          </p>

          <div className="dash-grid">
            <div className="dash-item">
              <small>Email</small>
              <b>{member.email}</b>
            </div>
            <div className="dash-item">
              <small>Phone</small>
              <b>{member.phone}</b>
            </div>
            <div className="dash-item">
              <small>City</small>
              <b>{member.city}</b>
            </div>
            <div className="dash-item">
              <small>Birthday</small>
              <b>{member.birthday}</b>
            </div>
            {member.platform && (
              <div className="dash-item">
                <small>Platform</small>
                <b>{member.platform}</b>
              </div>
            )}
            {member.platform_id && (
              <div className="dash-item">
                <small>Platform ID</small>
                <b>{member.platform_id}</b>
              </div>
            )}
          </div>
        </div>

        <div className="dash-card">
          <h3 style={{ fontSize: 20, letterSpacing: '-0.03em', marginBottom: 8 }}>
            Join the group
          </h3>
          <p style={{ color: 'var(--ink-3)', marginBottom: 22, fontSize: 14, lineHeight: 1.6 }}>
            Daily signals, direct support and a community that trades seriously. Reach us on any of
            these channels.
          </p>

          <SocialRow />

          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 24 }}>
            <a
              className="btn btn-primary btn-sm"
              href={SOCIALS.whatsapp1}
              target="_blank"
              rel="noreferrer"
            >
              WhatsApp group
            </a>
            <a
              className="btn btn-glass btn-sm"
              href={SOCIALS.telegram}
              target="_blank"
              rel="noreferrer"
            >
              Telegram — @CeylonTraders18
            </a>
          </div>
        </div>

        {member.member_type === 'existing' && (
          <div className="dash-card">
            <h3 style={{ fontSize: 20, letterSpacing: '-0.03em', marginBottom: 8 }}>
              Share your experience
            </h3>
            <p style={{ color: 'var(--ink-3)', marginBottom: 20, fontSize: 14, lineHeight: 1.6 }}>
              As an existing member you can post feedback on the homepage. It helps other traders
              decide.
            </p>
            <Link className="btn btn-primary btn-sm" href="/#feedback">
              Write feedback
            </Link>
          </div>
        )}

        <div className="dash-card">
          <h3 style={{ fontSize: 20, letterSpacing: '-0.03em', marginBottom: 8 }}>
            Your platforms
          </h3>
          <p style={{ color: 'var(--ink-3)', marginBottom: 20, fontSize: 14 }}>
            Open any of the platforms we support.
          </p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            {PLATFORM_LINKS.map((p) => (
              <a
                key={p.name}
                className="btn btn-glass btn-sm"
                href={p.url}
                target="_blank"
                rel="noreferrer"
              >
                {p.name}
              </a>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
