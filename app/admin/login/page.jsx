'use client';
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';

export default function AdminLoginPage() {
  const router = useRouter();
  const [form, setForm] = useState({ email: '', password: '' });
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
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Login වෙන්න බැරි වුණා.');
        return;
      }
      router.push('/admin');
      router.refresh();
    } catch {
      setError('Network error එකක් වුණා.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', padding: 20 }}>
      <div className="modal-box" style={{ maxWidth: 440 }}>
        <Link href="/" className="logo" style={{ marginBottom: 22 }}>
          <span className="logo-mark">CT</span>
          <span>Ceylon<span className="gold-text">Traders</span></span>
        </Link>
        <h3 className="modal-title">🔐 Admin Panel Login</h3>
        <p className="modal-sub">Admin Email සහ Password එක දාලා Login වෙන්න.</p>
        {error && <div className="form-error">{error}</div>}
        <form onSubmit={submit}>
          <div className="form-group">
            <label>Admin Email</label>
            <input type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} required placeholder="admin@ceylontraders.com" />
          </div>
          <div className="form-group">
            <label>Password</label>
            <input type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required placeholder="••••••••" />
          </div>
          <button className="btn btn-gold" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
            {loading ? <span className="spinner" /> : 'Login වෙන්න'}
          </button>
        </form>
        <p className="modal-switch"><Link href="/" style={{ color: 'var(--gold-2)', fontWeight: 700 }}>← Home එකට ආපහු</Link></p>
      </div>
    </div>
  );
}
