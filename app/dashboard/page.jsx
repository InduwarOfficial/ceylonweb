'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { SocialRow, SOCIALS } from '../../components/SocialIcons';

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
          <div className="spinner" style={{ width: 40, height: 40, borderWidth: 4, color: 'var(--gold)' }} />
          <p style={{ color: 'var(--muted)', marginTop: 16 }}>Loading...</p>
        </div>
      </div>
    );
  }

  if (!member) return null;

  return (
    <div className="dashboard-wrap">
      <div className="container">
        <header className="navbar">
          <Link href="/" className="logo">
            <span className="logo-mark">CT</span>
            <span>Ceylon<span className="gold-text">Traders</span></span>
          </Link>
          <div className="nav-actions">
            <span style={{ color: 'var(--muted)', fontSize: '0.92rem' }}>👋 {member.name}</span>
            <button className="btn btn-glass btn-sm" onClick={logout}>Logout</button>
          </div>
        </header>

        <div className="dash-card">
          <h2 style={{ fontSize: '1.7rem' }}>Welcome, <span className="gold-text">{member.name}</span>! 🎉</h2>
          <p style={{ color: 'var(--muted)', marginTop: 6 }}>
            {member.member_type === 'new' ? '🆕 New Member' : '📈 Existing Member'}
            {'  •  '}
            <span className={`badge ${member.approval_status === 'approved' ? 'badge-green' : 'badge-gold'}`}>
              {member.approval_status === 'approved' ? '✓ Approved' : '⏳ Pending Approval'}
            </span>
          </p>

          <div className="dash-grid">
            <div className="dash-item"><small>Email</small><b>{member.email}</b></div>
            <div className="dash-item"><small>Phone</small><b>{member.phone}</b></div>
            <div className="dash-item"><small>City</small><b>{member.city}</b></div>
            <div className="dash-item"><small>Birthday</small><b>{member.birthday}</b></div>
            {member.platform && (
              <>
                <div className="dash-item"><small>Platform</small><b>{member.platform}</b></div>
                <div className="dash-item"><small>Platform ID</small><b>{member.platform_id}</b></div>
              </>
            )}
          </div>
        </div>

        <div className="dash-card">
          <h3 style={{ fontSize: '1.3rem', marginBottom: 8 }}>🎯 අපේ VIP Group එකට Join වෙන්න</h3>
          <p style={{ color: 'var(--muted)', marginBottom: 20 }}>
            Daily Quality Signals, Expert Support සහ Profit කරන Community එකක්. Group එකට එන්න අපිව සම්බන්ධ වෙන්න:
          </p>
          <SocialRow />
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', marginTop: 22 }}>
            <a className="btn btn-emerald" href={SOCIALS.whatsapp1} target="_blank" rel="noreferrer">📱 WhatsApp Group</a>
            <a className="btn btn-glass" href={SOCIALS.telegram} target="_blank" rel="noreferrer">✈️ Telegram: @CeylonTraders18</a>
          </div>
        </div>

        <div className="dash-card">
          <h3 style={{ fontSize: '1.3rem', marginBottom: 8 }}>📈 Trading Platforms</h3>
          <p style={{ color: 'var(--muted)', marginBottom: 18 }}>ඔයා කැමති Platform එකෙන් Trade කරන්න පුළුවන්:</p>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
            <a className="btn btn-glass btn-sm" href="https://www.exness.com" target="_blank" rel="noreferrer">Exness →</a>
            <a className="btn btn-glass btn-sm" href="https://www.neex.com" target="_blank" rel="noreferrer">Neex →</a>
            <a className="btn btn-glass btn-sm" href="https://www.mexc.com" target="_blank" rel="noreferrer">Mexc →</a>
            <a className="btn btn-glass btn-sm" href="https://www.weex.com" target="_blank" rel="noreferrer">Weex →</a>
          </div>
        </div>
      </div>
    </div>
  );
}
