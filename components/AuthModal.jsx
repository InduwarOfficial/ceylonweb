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
    return () => {
      document.body.style.overflow = '';
    };
  }, [open, initialMode]);

  useEffect(() => {
    function onKey(e) {
      if (e.key === 'Escape') onClose();
    }
    if (open) window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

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
        setError(
          data.detail ? `${data.error} (${data.detail})` : data.error || 'We could not complete your registration.'
        );
        return;
      }
      setSuccess(data.message);
      setTimeout(() => {
        setMode('signin');
        setSuccess('');
        setLoginForm({ email: form.email, password: '' });
      }, 2400);
    } catch {
      setError('Network error. Please try again.');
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
        setError(
          data.detail ? `${data.error} (${data.detail})` : data.error || 'We could not sign you in.'
        );
        return;
      }
      onClose();
      router.push('/dashboard');
      router.refresh();
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()} role="dialog" aria-modal="true">
        <button className="modal-close" onClick={onClose} aria-label="Close">
          ✕
        </button>

        {/* ================= SIGN IN ================= */}
        {mode === 'signin' && (
          <>
            <h3 className="modal-title">Welcome back.</h3>
            <p className="modal-sub">Sign in with the email and password you registered with.</p>

            {waitingPlatform && (
              <div className="waiting-glass">
                <span className="hourglass">⏳</span>
                <h4>Your {waitingPlatform} Id Not Approved By Admin</h4>
                <p>
                  Your {waitingPlatform} ID is still awaiting verification. Our admin has been
                  notified and will approve it shortly.
                </p>
                <div className="waiting-dots">
                  <span />
                  <span />
                  <span />
                </div>
              </div>
            )}

            {error && <div className="form-error">{error}</div>}
            {success && <div className="form-success">{success}</div>}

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
              <button
                className="btn btn-primary btn-block"
                style={{ marginTop: 8 }}
                disabled={loading}
              >
                {loading ? <span className="spinner" /> : 'Sign In'}
              </button>
            </form>

            <p className="modal-switch">
              Don&apos;t have an account?{' '}
              <button
                onClick={() => {
                  setMode('register');
                  setStep('choose');
                  setError('');
                  setWaitingPlatform('');
                }}
              >
                Register
              </button>
            </p>
          </>
        )}

        {/* ================= REGISTER — CHOOSE TYPE ================= */}
        {mode === 'register' && step === 'choose' && (
          <>
            <h3 className="modal-title">Join CeylonTraders.</h3>
            <p className="modal-sub">
              Choose how you would like to register. It takes less than a minute.
            </p>

            <div className="member-type-grid">
              <div
                className="member-type-card"
                onClick={() => {
                  setMemberType('new');
                  setStep('form');
                  setError('');
                }}
              >
                <div className="big-icon">✦</div>
                <h4>New Member</h4>
                <p>For traders joining us for the first time</p>
              </div>
              <div
                className="member-type-card"
                onClick={() => {
                  setMemberType('existing');
                  setStep('form');
                  setError('');
                }}
              >
                <div className="big-icon">◆</div>
                <h4>Existing Member</h4>
                <p>For traders who already have a platform account</p>
              </div>
            </div>

            <p className="modal-switch">
              Already have an account?{' '}
              <button onClick={() => setMode('signin')}>Sign In</button>
            </p>
          </>
        )}

        {/* ================= REGISTER — FORM ================= */}
        {mode === 'register' && step === 'form' && (
          <>
            <button
              className="back-link"
              onClick={() => {
                setStep('choose');
                setError('');
              }}
            >
              ← Back
            </button>
            <h3 className="modal-title">
              {memberType === 'new' ? 'New Member' : 'Existing Member'}
            </h3>
            <p className="modal-sub">
              {memberType === 'new'
                ? 'Fill in your details to create your CeylonTraders account.'
                : 'Add your details and your trading platform ID so we can verify you.'}
            </p>

            {error && <div className="form-error">{error}</div>}
            {success && <div className="form-success">{success}</div>}

            <form onSubmit={handleRegister}>
              <div className="form-group">
                <label>Name</label>
                <input
                  type="text"
                  placeholder="Your full name"
                  value={form.name}
                  onChange={(e) => set('name', e.target.value)}
                  required
                />
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>Email</label>
                  <input
                    type="email"
                    placeholder="you@example.com"
                    value={form.email}
                    onChange={(e) => set('email', e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Phone Number</label>
                  <input
                    type="tel"
                    placeholder="07X XXX XXXX"
                    value={form.phone}
                    onChange={(e) => set('phone', e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-row">
                <div className="form-group">
                  <label>City</label>
                  <input
                    type="text"
                    placeholder="Your city"
                    value={form.city}
                    onChange={(e) => set('city', e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Birthday</label>
                  <input
                    type="date"
                    value={form.birthday}
                    onChange={(e) => set('birthday', e.target.value)}
                    required
                  />
                </div>
              </div>

              {memberType === 'existing' && (
                <>
                  <div className="form-group">
                    <label>Platform</label>
                    <select
                      value={form.platform}
                      onChange={(e) => set('platform', e.target.value)}
                      required
                    >
                      <option value="">Select a platform</option>
                      {PLATFORMS.map((p) => (
                        <option key={p} value={p}>
                          {p}
                        </option>
                      ))}
                    </select>
                  </div>

                  {form.platform && (
                    <div className="form-group" style={{ animation: 'fadeUp .45s cubic-bezier(.16,1,.3,1) both' }}>
                      <label>{idLabel(form.platform)}</label>
                      <input
                        type="text"
                        placeholder={`Your ${form.platform} ${
                          form.platform === 'Mexc' || form.platform === 'Weex' ? 'UID' : 'ID'
                        }`}
                        value={form.platformId}
                        onChange={(e) => set('platformId', e.target.value)}
                        required
                      />
                      <p className="field-hint">
                        Your ID is checked against our verified list. If it is not there yet, an
                        admin will approve it manually.
                      </p>
                    </div>
                  )}
                </>
              )}

              <div className="form-row">
                <div className="form-group">
                  <label>Password</label>
                  <input
                    type="password"
                    placeholder="At least 6 characters"
                    value={form.password}
                    onChange={(e) => set('password', e.target.value)}
                    required
                  />
                </div>
                <div className="form-group">
                  <label>Confirm Password</label>
                  <input
                    type="password"
                    placeholder="Re-enter your password"
                    value={form.confirmPassword}
                    onChange={(e) => set('confirmPassword', e.target.value)}
                    required
                  />
                </div>
              </div>

              <button
                className="btn btn-primary btn-block"
                style={{ marginTop: 8 }}
                disabled={loading}
              >
                {loading ? <span className="spinner" /> : 'Register'}
              </button>
            </form>

            <p className="modal-switch">
              Already have an account?{' '}
              <button onClick={() => setMode('signin')}>Sign In</button>
            </p>
          </>
        )}
      </div>
    </div>
  );
}
