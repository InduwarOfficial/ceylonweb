'use client';
import Logo from '../../../components/Logo';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function AdminLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState('ceylontraders379@gmail.com');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  async function submit(e) {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Incorrect email or password.');
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'grid',
        placeItems: 'center',
        padding: 24,
        background: 'var(--bg-soft)',
      }}
    >
      <div style={{ width: '100%', maxWidth: 400 }}>
        <Link
          href="/"
          className="logo"
          style={{ justifyContent: 'center', marginBottom: 30, display: 'flex' }}
        >
          <Logo size="admin" />
          <span>CeylonTraders</span>
        </Link>

        <div
          style={{
            background: '#fff',
            border: '1px solid var(--line-soft)',
            borderRadius: 'var(--r-xl)',
            padding: '36px 30px',
            boxShadow: '0 24px 60px rgba(0,0,0,.07)',
            animation: 'modalIn .5s cubic-bezier(.16,1,.3,1) both',
          }}
        >
          <h1
            style={{
              fontSize: 25,
              fontWeight: 600,
              letterSpacing: '-0.035em',
              textAlign: 'center',
            }}
          >
            Admin access
          </h1>
          <p
            style={{
              marginTop: 8,
              marginBottom: 26,
              textAlign: 'center',
              fontSize: 13.5,
              color: 'var(--ink-3)',
            }}
          >
            Sign in to manage members, IDs and approvals.
          </p>

          {error && <div className="form-error">{error}</div>}

          <form onSubmit={submit}>
            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="username"
              />
            </div>
            <div className="form-group">
              <label>Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                required
                autoComplete="current-password"
              />
            </div>
            <button
              className="btn btn-primary btn-block"
              style={{ marginTop: 8 }}
              disabled={loading}
            >
              {loading ? <span className="spinner" /> : 'Sign in'}
            </button>
          </form>
        </div>

        <p
          style={{
            textAlign: 'center',
            marginTop: 20,
            fontSize: 12.5,
            color: 'var(--ink-4)',
          }}
        >
          Authorised personnel only.
        </p>
      </div>
    </div>
  );
}
