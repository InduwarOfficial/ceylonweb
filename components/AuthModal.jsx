'use client';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

const PLATFORMS = ['Exness', 'Neex', 'Mexc', 'Weex'];

function idLabel(platform) {
  if (platform === 'Neex') return 'Enter Your Neex Id';
  if (platform === 'Exness') return 'Enter Your Exness Id';
  if (platform === 'Mexc') return 'Enter Your Mexc Uid';
  if (platform === 'Weex') return 'Enter Your Weex Uid';
  return 'Enter Your Id / Uid';
}

const emptyRegister = {
  name: '',
  email: '',
  phone: '',
  city: '',
  birthday: '',
  password: '',
  confirmPassword: '',
  platform: '',
  platformId: '',
};

export default function AuthModal({ open, initialMode, onClose }) {
  const router = useRouter();
  const [mode, setMode] = useState('register'); // register | signin
  const [step, setStep] = useState('choose'); // choose | form
  const [memberType, setMemberType] = useState('new'); // new | existing
  const [form, setForm] = useState(emptyRegister);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [waitingPlatform, setWaitingPlatform] = useState('');

  useEffect(() => {
    if (open) {
      setMode(initialMode || 'register');
      setStep('choose');
      setError('');
      setSuccess('');
      setWaitingPlatform('');
      setForm(emptyRegister);
      setLoginForm({ email: '', password: '' });
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => { document.body.style.overflow = ''; };
  }, [open, initialMode]);

  if (!open) return null;

  const set = (key, value) => setForm((f) => ({ ...f, [key]: value }));

  async function handleRegister(e) {
    e.preventDefault();
    setError('');
    setSuccess('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ memberType, ...form }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Register වෙන්න බැරි වුණා.');
        return;
      }
      setSuccess(data.message);
      // 1.6s වලින් Sign In එකට මාරු වෙන්න
      setTimeout(() => {
        setMode('signin');
        setSuccess('');
        setLoginForm({ email: form.email, password: '' });
      }, 2200);
    } catch {
      setError('Network error එකක් වුණා. නැවත උත්සාහ කරන්න.');
    } finally {
      setLoading(false);
    }
  }

  async function handleLogin(e) {
    e.preventDefault();
    setError('');
    setWaitingPlatform('');
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(loginForm),
      });
      const data = await res.json();
      if (!res.ok) {
        if (data.code === 'WAITING') {
          setWaitingPlatform(data.platform || 'Platform');
        }
        setError(data.error || 'Sign In වෙන්න බැරි වුණා.');
        return;
      }
      onClose();
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Network error එකක් වුණා. නැවත උත්සාහ කරන්න.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose} aria-label="Close">✕</button>

        {/* ============ SIGN IN ============ */}
        {mode === 'signin' && (
          <>
            <h3 className="modal-title">Welcome Back 👋</h3>
            <p className="modal-sub">ඔයාගේ Email සහ Password එක දාලා Sign In කරන්න.</p>

            {waitingPlatform && (
              <div className="waiting-glass">
                <span className="hourglass">⏳</span>
                <h4>Your {waitingPlatform} Id Not Approved By Admin</h4>
                <p>ඔයාගේ {waitingPlatform} ID එක තවම Admin විසින් Approve කරලා නැහැ. කරුණාකරලා ටිකක් ඉන්න. Approve කරාම ඔයාට Sign In කරන්න පුළුවන්.</p>
              </div>
            )}

            {error && !waitingPlatform && <div className="form-error">{error}</div>}
            {error && waitingPlatform && <div className="form-error">{error}</div>}

            <form onSubmit={handleLogin}>
              <div className="form-group">
                <label>Email</label>
                <input
                  type="email"
                  placeholder="you@example.com"
                  value={loginForm.email}
                  onChange={(e) => setLoginForm({ ...loginForm, email: e.target.value })}
                  required
                />
              </div>
              <div className="form-group">
                <label>Password</label>
                <input
                  type="password"
                  placeholder="••••••••"
                  value={loginForm.password}
                  onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                  required
                />
              </div>
              <button className="btn btn-gold" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
                {loading ? <span className="spinner" /> : 'Sign In'}
              </button>
            </form>

            <p className="modal-switch">
              Account එකක් නැද්ද? <button onClick={() => { setMode('register'); setStep('choose'); setError(''); }}>Register වෙන්න</button>
            </p>
          </>
        )}

        {/* ============ REGISTER - CHOOSE TYPE ============ */}
        {mode === 'register' && step === 'choose' && (
          <>
            <h3 className="modal-title">Join CeylonTraders 🚀</h3>
            <p className="modal-sub">ඔයා කවුද කියලා තෝරන්න — New Member ද Existing Member ද?</p>

            <div className="member-type-grid">
              <div
                className="member-type-card"
                onClick={() => { setMemberType('new'); setStep('form'); setError(''); }}
              >
                <div className="big-icon">🆕</div>
                <h4>New Member</h4>
                <p>අලුතෙන්ම Join වෙන්න ඕන අය සඳහා</p>
              </div>
              <div
                className="member-type-card"
                onClick={() => { setMemberType('existing'); setStep('form'); setError(''); }}
              >
                <div className="big-icon">📈</div>
                <h4>Existing Member</h4>
                <p>දැනටමත් Trading Account එකක් තියෙන අය සඳහා</p>
              </div>
            </div>

            <p className="modal-switch">
              දැනටමත් Account එකක් තියෙනවද? <button onClick={() => setMode('signin')}>Sign In කරන්න</button>
            </p>
          </>
        )}

        {/* ============ REGISTER - FORM ============ */}
        {mode === 'register' && step === 'form' && (
          <>
            <button className="back-link" onClick={() => { setStep('choose'); setError(''); }}>← ආපහු</button>
            <h3 className="modal-title">{memberType === 'new' ? '🆕 New Member Register' : '📈 Existing Member Register'}</h3>
            <p className="modal-sub">
              {memberType === 'new'
                ? 'ඔයාගේ විස්තර ටික පුරවලා Register වෙන්න.'
                : 'ඔයාගේ විස්තර සහ Trading Platform ID එක දාලා Register වෙන්න.'}
            </p>

            {error && <div className="form-error">{error}</div>}
            {success && <div className="form-success">{success}</div>}

            <form onSubmit={handleRegister}>
              <div className="form-group">
                <label>Name</label>
                <input type="text" placeholder="ඔයාගේ සම්පූර්ණ නම" value={form.name} onChange={(e) => set('name', e.target.value)} required />
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>Email</label>
                  <input type="email" placeholder="you@example.com" value={form.email} onChange={(e) => set('email', e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Phone Number</label>
                  <input type="tel" placeholder="07X XXX XXXX" value={form.phone} onChange={(e) => set('phone', e.target.value)} required />
                </div>
              </div>
              <div className="form-row">
                <div className="form-group">
                  <label>City</label>
                  <input type="text" placeholder="ඔයාගේ නගරය" value={form.city} onChange={(e) => set('city', e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Birthday</label>
                  <input type="date" value={form.birthday} onChange={(e) => set('birthday', e.target.value)} required />
                </div>
              </div>

              {memberType === 'existing' && (
                <>
                  <div className="form-group">
                    <label>Platform</label>
                    <select value={form.platform} onChange={(e) => set('platform', e.target.value)} required>
                      <option value="">-- Platform එකක් තෝරන්න --</option>
                      {PLATFORMS.map((p) => (
                        <option key={p} value={p}>{p}</option>
                      ))}
                    </select>
                  </div>
                  {form.platform && (
                    <div className="form-group" style={{ animation: 'fadeUp .4s ease both' }}>
                      <label>{idLabel(form.platform)}</label>
                      <input
                        type="text"
                        placeholder={`${form.platform} ID / UID එක මෙතන ටයිප් කරන්න`}
                        value={form.platformId}
                        onChange={(e) => set('platformId', e.target.value)}
                        required
                      />
                    </div>
                  )}
                </>
              )}

              <div className="form-row">
                <div className="form-group">
                  <label>Password</label>
                  <input type="password" placeholder="••••••••" value={form.password} onChange={(e) => set('password', e.target.value)} required />
                </div>
                <div className="form-group">
                  <label>Confirm Password</label>
                  <input type="password" placeholder="නැවත ටයිප් කරන්න" value={form.confirmPassword} onChange={(e) => set('confirmPassword', e.target.value)} required />
                </div>
              </div>

              <button className="btn btn-gold" style={{ width: '100%', justifyContent: 'center' }} disabled={loading}>
                {loading ? <span className="spinner" /> : 'Register වෙන්න'}
              </button>
            </form>

            <p className="modal-switch">
              දැනටමත් Account එකක් තියෙනවද? <button onClick={() => setMode('signin')}>Sign In කරන්න</button>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
