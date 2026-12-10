'use client';
import Logo from './Logo';
import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { SOCIALS } from './SocialIcons';
import { profilePhoto } from '../lib/image';

const PLATFORMS = ['Exness', 'Neex', 'Binance', 'Mexc', 'Weex'];

const PLATFORM_META = [
  { name: 'Exness', logo: '/logos/exness.png' },
  { name: 'Neex', logo: '/logos/neex.png' },
  { name: 'Binance', logo: '/logos/binance.png' },
  { name: 'Mexc', logo: '/logos/mexc.png' },
  { name: 'Weex', logo: '/logos/weex.png' },
];

function PlatformSelect({ value, onChange }) {
  return (
    <div className="ppick" role="radiogroup" aria-label="Trading platform">
      {PLATFORM_META.map((p) => (
        <button
          key={p.name}
          type="button"
          role="radio"
          aria-checked={value === p.name}
          className={`ppick-tile${value === p.name ? ' is-on' : ''}`}
          onClick={() => onChange(p.name)}
        >
          <span className="ppick-logo">
            <img src={p.logo} alt="" />
          </span>
          <span className="ppick-name">{p.name}</span>
        </button>
      ))}
    </div>
  );
}

/* ROUND 53 — the brokers ask for an MT5 trading account; the crypto
   exchanges ask for a UID. Each gets its own wording. */
function idLabel(platform) {
  if (platform === 'Exness') return 'Enter Your Exness Trading Account ID (MT5 ID)';
  if (platform === 'Neex') return 'Enter Your Neex Trading Account ID (MT5 ID)';
  if (platform === 'Mexc') return 'Enter Your Mexc UID';
  if (platform === 'Weex') return 'Enter Your Weex UID';
  if (platform === 'Binance') return 'Enter Your Binance UID';
  return 'Enter Your ID / UID';
}

function idPlaceholder(platform) {
  if (platform === 'Exness') return 'Your Exness MT5 account number';
  if (platform === 'Neex') return 'Your Neex MT5 account number';
  if (platform === 'Mexc') return 'Your Mexc UID';
  if (platform === 'Weex') return 'Your Weex UID';
  if (platform === 'Binance') return 'Your Binance UID';
  return 'Your ID / UID';
}

const COUNTRIES = [
  'Sri Lanka',
  'India',
  'Pakistan',
  'Bangladesh',
  'Nepal',
  'Maldives',
  'United Arab Emirates',
  'Saudi Arabia',
  'Qatar',
  'Kuwait',
  'Oman',
  'Bahrain',
  'Malaysia',
  'Singapore',
  'Australia',
  'United Kingdom',
  'United States',
  'Canada',
  'Germany',
  'France',
  'Italy',
  'Netherlands',
  'Switzerland',
  'Sweden',
  'Norway',
  'Japan',
  'South Korea',
  'China',
  'Thailand',
  'Indonesia',
  'Philippines',
  'Vietnam',
  'South Africa',
  'Kenya',
  'Nigeria',
  'New Zealand',
  'Ireland',
  'Spain',
  'Portugal',
  'Turkey',
  'Other',
];

const SRI_LANKA_PROVINCES = [
  'Western',
  'Central',
  'Southern',
  'Northern',
  'Eastern',
  'North Western',
  'North Central',
  'Uva',
  'Sabaragamuwa',
];

/* 0771234567 or +94771234567 — nine digits after the 0 / after +94 */
function checkPhone(input) {
  const raw = String(input || '').replace(/[\s()\-]/g, '');
  if (!raw) return 'Please enter your phone number.';
  let digits = '';
  if (raw.startsWith('+94')) digits = raw.slice(3);
  else if (raw.startsWith('0094')) digits = raw.slice(4);
  else if (raw.startsWith('94') && raw.length > 9) digits = raw.slice(2);
  else if (raw.startsWith('0')) digits = raw.slice(1);
  else digits = raw;
  if (!/^\d+$/.test(digits)) return 'A phone number can only contain digits.';
  if (digits.length !== 9) {
    return 'Enter 9 digits after 0 or after +94 — for example 0771234567 or +94771234567.';
  }
  return '';
}

const emptyRegister = {
  name: '',
  email: '',
  phone: '',
  city: '',
  country: 'Sri Lanka',
  province: '',
  birthday: '',
  password: '',
  confirmPassword: '',
  platform: '',
  platformId: '',
  avatar: '',
};

function strength(pw) {
  if (!pw) return 0;
  let score = 0;
  if (pw.length >= 6) score++;
  if (pw.length >= 10) score++;
  if (/[^a-zA-Z0-9]/.test(pw) || /[A-Z]/.test(pw)) score++;
  return Math.min(3, score);
}

export default function AuthModal({ open, initialMode, onClose }) {
  const router = useRouter();
  const [mode, setMode] = useState('register'); // register | signin
  const [step, setStep] = useState('choose'); // choose | form
  const [memberType, setMemberType] = useState('new'); // new | existing
  const [form, setForm] = useState(emptyRegister);
  const [photoBusy, setPhotoBusy] = useState(false);
  const [loginForm, setLoginForm] = useState({ email: '', password: '' });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [waitingPlatform, setWaitingPlatform] = useState('');
  const [showPw, setShowPw] = useState(false);
  // ROUND 53 — does this trading account already belong to a member?
  const [idCheck, setIdCheck] = useState({ busy: false, taken: false, message: '' });

  useEffect(() => {
    if (mode !== 'register' || memberType !== 'existing' || step !== 'form') {
      setIdCheck({ busy: false, taken: false, message: '' });
      return undefined;
    }
    const value = String(form.platformId || '').replace(/\s+/g, '');
    if (value.length < 4) {
      setIdCheck({ busy: false, taken: false, message: '' });
      return undefined;
    }

    let alive = true;
    setIdCheck((prev) => ({ ...prev, busy: true }));
    const timer = setTimeout(() => {
      fetch('/api/auth/check-id', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ platformId: value }),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (!alive || !data) return;
          setIdCheck({
            busy: false,
            taken: data.available === false,
            message: data.available === false ? data.message || 'That ID is already registered.' : '',
          });
        })
        .catch(() => {
          if (alive) setIdCheck({ busy: false, taken: false, message: '' });
        });
    }, 550);

    return () => {
      alive = false;
      clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [form.platformId, memberType, mode, step]);

  useEffect(() => {
    if (open) {
      setMode(initialMode || 'register');
      setStep('choose');
      setError('');
      setSuccess('');
      setWaitingPlatform('');
      setShowPw(false);
      setForm({ ...emptyRegister });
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
  const pwLevel = strength(form.password);

  const stepIndex = mode === 'signin' ? 2 : step === 'choose' ? 1 : 2;

  async function pickPhoto(e) {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    setPhotoBusy(true);
    try {
      const avatar = await profilePhoto(file, 256);
      set({ avatar });
    } catch (err) {
      setError(err.message);
    } finally {
      setPhotoBusy(false);
      e.target.value = '';
    }
  }

  async function handleRegister(e) {
    e.preventDefault();
    setError('');
    // one trading account, one member — say it before the request goes out
    if (memberType === 'existing' && idCheck.taken) {
      setError(idCheck.message || 'That trading account ID is already registered.');
      return;
    }
    if (memberType === 'existing' && !form.platform) {
      setError('Please choose your trading platform.');
      return;
    }
    const phoneProblem = checkPhone(form.phone);
    if (phoneProblem) {
      setError(phoneProblem);
      return;
    }
    if (form.country === 'Sri Lanka' && !form.province) {
      setError('Please select your province.');
      return;
    }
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
          data.detail
            ? `${data.error} (${data.detail})`
            : data.error || 'We could not complete your registration.'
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
        if (data.code === 'WAITING') setWaitingPlatform(data.platform || 'Platform');
        setError(
          data.detail ? `${data.error} (${data.detail})` : data.error || 'We could not sign you in.'
        );
        return;
      }
      // Admin credentials to the same form open the admin panel directly.
      if (data.admin) {
        router.push(data.redirect || '/admin');
        router.refresh();
        // Give the panel a beat to boot before the modal disappears.
        setTimeout(onClose, 200);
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
      <div className="modal-shell">
      <div
        className="modal-box auth-modal"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <button className="modal-close" onClick={onClose} aria-label="Close">
          ✕
        </button>

        <div className="modal-inner">
          {/* ---------- header ---------- */}
          <div className="modal-head">
            <Logo size="modal" />
            <span className="mh-text">CeylonTraders</span>
            <span className="mh-step">
              {mode === 'signin' ? 'Secure sign in' : `Step ${stepIndex} of 2`}
            </span>
          </div>

          <div className="step-track">
            <span className="done" />
            <span className={stepIndex >= 2 ? 'done' : 'active'} />
          </div>

          {/* ================= SIGN IN ================= */}
          {mode === 'signin' && (
            <>
              <h3 className="modal-title">Welcome back.</h3>
              <p className="modal-sub">
                Sign in with the email and password you registered with.
              </p>

              <div className="form-section">
                <span>Your account</span>
              </div>

              {waitingPlatform && (
                <div className="wait-card">
                  <div className="wait-card-inner">
                    <div className="wait-ring">
                      <span className="r1" />
                      <span className="r2" />
                      <span className="core">⏳</span>
                    </div>

                    <div className="wait-eyebrow">Verification in progress</div>
                    <h4 className="wait-title">
                      Your <em>{waitingPlatform}</em> Id Not Approved By Admin
                    </h4>
                    <p className="wait-sub">
                      Your {waitingPlatform} ID is queued for review. You can sign in the moment
                      it is approved.
                    </p>

                    <ul className="wait-steps">
                      <li>
                        <span className="tick">✓</span>
                        <span>Registration received and your ID was submitted.</span>
                      </li>
                      <li>
                        <span className="tick">✓</span>
                        <span>Our admin has been notified by email.</span>
                      </li>
                      <li className="pending">
                        <span className="tick" />
                        <span>Waiting for manual approval — usually same day.</span>
                      </li>
                    </ul>

                    <div className="wait-actions">
                      <a
                        href={SOCIALS.whatsappApproval}
                        target="_blank"
                        rel="noreferrer noopener"
                        title={`Chat with us on WhatsApp · ${SOCIALS.whatsappNumber}`}
                      >
                        WhatsApp us
                      </a>
                      <a href={SOCIALS.telegram} target="_blank" rel="noreferrer">
                        Telegram
                      </a>
                    </div>

                    <p className="wait-note">You do not need to register again.</p>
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
                    autoComplete="email"
                  />
                </div>

                <div className="form-group">
                  <label>Password</label>
                  <div className="input-action pw-wrap">
                    <input
                      type={showPw ? 'text' : 'password'}
                      placeholder="Your password"
                      value={loginForm.password}
                      onChange={(e) => setLoginForm({ ...loginForm, password: e.target.value })}
                      required
                      autoComplete="current-password"
                    />
                    <button
                      type="button"
                      className="pw-eye"
                      onClick={() => setShowPw(!showPw)}
                      aria-label={showPw ? 'Hide password' : 'Show password'}
                      title={showPw ? 'Hide password' : 'Show password'}
                    >
                      {showPw ? (
                        <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
                          <path
                            d="M3 3l18 18"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                          />
                          <path
                            d="M10.6 6.3A9.6 9.6 0 0 1 12 6.2c5 0 8.5 5.8 8.5 5.8a17 17 0 0 1-2.8 3.4M6.4 8.1A16.6 16.6 0 0 0 3.5 12s3.5 5.8 8.5 5.8c1.3 0 2.4-.4 3.4-.9"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinecap="round"
                            strokeLinejoin="round"
                          />
                        </svg>
                      ) : (
                        <svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true">
                          <path
                            d="M3.5 12S7 6.2 12 6.2 20.5 12 20.5 12 17 17.8 12 17.8 3.5 12 3.5 12Z"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                            strokeLinejoin="round"
                          />
                          <circle
                            cx="12"
                            cy="12"
                            r="2.8"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="1.8"
                          />
                        </svg>
                      )}
                    </button>
                  </div>
                </div>

                <div className="auth-help">
                  <span>Trouble signing in?</span>
                  <a
                    href={SOCIALS.whatsappHelp}
                    target="_blank"
                    rel="noreferrer noopener"
                    title={`Chat with us on WhatsApp · ${SOCIALS.whatsappNumber}`}
                  >
                    Message us on WhatsApp
                  </a>
                </div>

                <button
                  className="btn btn-primary btn-block"
                  style={{ marginTop: 14 }}
                  disabled={loading}
                >
                  {loading ? (
                    <span className="spinner" />
                  ) : (
                    <>
                      Sign In
                      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                        <path
                          d="M5 12h13m-5.5-5.5L18 12l-5.5 5.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </>
                  )}
                </button>
              </form>

              <p className="auth-trust">
                <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                  <path
                    d="M12 3.2 19 6v5.6c0 4.3-3 7.4-7 9.2-4-1.8-7-4.9-7-9.2V6l7-2.8Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M8.8 12.1l2.2 2.2 4.2-4.3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Members sign in after an admin verifies their trading ID.
              </p>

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

          {/* ================= REGISTER — CHOOSE ================= */}
          {mode === 'register' && step === 'choose' && (
            <>
              <h3 className="modal-title">Join CeylonTraders.</h3>
              <p className="modal-sub">
                Choose how you would like to register. It takes less than a minute.
              </p>

              <div className="member-type-grid">
                <button
                  type="button"
                  className="member-type-card"
                  onClick={() => {
                    setMemberType('new');
                    setStep('form');
                    setError('');
                  }}
                >
                  <span className="mt-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="20" height="20">
                      <path
                        d="M10 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 1.8c-3 0-5.6 1.6-5.6 3.6V20h11.2v-2.6c0-2-2.6-3.6-5.6-3.6Z"
                        fill="currentColor"
                      />
                      <path
                        d="M18.4 7.2h1.6v2.4h2.4v1.6H20V13.6h-1.6V11.2H16V9.6h2.4V7.2Z"
                        fill="currentColor"
                      />
                    </svg>
                  </span>
                  <h4>New Member</h4>
                  <p>For traders joining us for the first time</p>
                  <span className="mt-arrow">
                    Continue
                    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                      <path
                        d="M9 6l6 6-6 6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </button>

                <button
                  type="button"
                  className="member-type-card"
                  onClick={() => {
                    setMemberType('existing');
                    setStep('form');
                    setError('');
                  }}
                >
                  <span className="mt-icon" aria-hidden="true">
                    <svg viewBox="0 0 24 24" width="20" height="20">
                      <path
                        d="M12 2.5 4.5 5.4v6.1c0 4.6 3.2 8.8 7.5 10 4.3-1.2 7.5-5.4 7.5-10V5.4L12 2.5Z"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.7"
                        strokeLinejoin="round"
                      />
                      <path
                        d="m8.6 11.8 2.4 2.4 4.4-4.6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.9"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <h4>Existing Member</h4>
                  <p>For traders who already have a platform account</p>
                  <span className="mt-arrow">
                    Continue
                    <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                      <path
                        d="M9 6l6 6-6 6"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                </button>
              </div>

              <p className="modal-switch">
                Already have an account? <button onClick={() => setMode('signin')}>Sign In</button>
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
                <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                  <path
                    d="M15 6l-6 6 6 6"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                Back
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
                <div className="reg-photo">
                  <span className={`reg-photo-frame${form.avatar ? ' is-set' : ''}`}>
                    {form.avatar ? (
                      <img src={form.avatar} alt="Your profile picture" />
                    ) : (
                      <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true">
                        <path
                          d="M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm0 2c-3.3 0-6 1.9-6 4.2V20h12v-1.8c0-2.3-2.7-4.2-6-4.2Z"
                          fill="currentColor"
                        />
                      </svg>
                    )}
                  </span>
                  <span className="reg-photo-text">
                    <b>Profile picture</b>
                    <em>
                      Optional — it appears on your feedback and your chart analysis. Square pictures
                      look best.
                    </em>
                  </span>
                  <label className="reg-photo-btn" htmlFor="reg-photo-input">
                    {photoBusy ? <span className="spinner" /> : form.avatar ? 'Change' : 'Upload'}
                    <input
                      id="reg-photo-input"
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={pickPhoto}
                    />
                  </label>
                  {form.avatar && (
                    <button
                      type="button"
                      className="reg-photo-clear"
                      onClick={() => set({ avatar: '' })}
                      aria-label="Remove picture"
                    >
                      ✕
                    </button>
                  )}
                </div>

                <div className="form-section">
                  <span>Personal details</span>
                </div>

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
                      autoComplete="email"
                    />
                  </div>
                  <div className="form-group">
                    <label>Phone Number</label>
                    <input
                      type="tel"
                      inputMode="tel"
                      placeholder="0771 234 567 or +94 771 234 567"
                      value={form.phone}
                      onChange={(e) => set('phone', e.target.value)}
                      required
                    />
                    <p className="field-hint">
                      9 digits after the 0, or +94 and 9 digits.
                    </p>
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Country</label>
                    <select
                      value={form.country}
                      onChange={(e) => {
                        set('country', e.target.value);
                        if (e.target.value !== 'Sri Lanka') set('province', '');
                      }}
                      required
                    >
                      {COUNTRIES.map((c) => (
                        <option key={c} value={c}>
                          {c}
                        </option>
                      ))}
                    </select>
                  </div>
                  {form.country === 'Sri Lanka' ? (
                    <div className="form-group reg-province">
                      <label>Province</label>
                      <select
                        value={form.province}
                        onChange={(e) => set('province', e.target.value)}
                        required
                      >
                        <option value="">Select your province…</option>
                        {SRI_LANKA_PROVINCES.map((pr) => (
                          <option key={pr} value={pr}>
                            {pr}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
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
                  )}
                </div>

                <div className="form-row">
                  {form.country === 'Sri Lanka' && (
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
                  )}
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
                    <div className="form-section">
                      <span>Trading account</span>
                    </div>
                    <div className="form-group">
                      <label>Platform</label>
                      <PlatformSelect
                        value={form.platform}
                        onChange={(p) => set('platform', p)}
                      />
                    </div>

                    {form.platform && (
                      <div
                        className="form-group"
                        style={{
                          animation: 'fadeUp .45s cubic-bezier(.16,1,.3,1) both',
                        }}
                      >
                        <label>{idLabel(form.platform)}</label>
                        <input
                          type="text"
                          placeholder={idPlaceholder(form.platform)}
                          value={form.platformId}
                          onChange={(e) => set('platformId', e.target.value)}
                          required
                        />
                        {idCheck.taken ? (
                          <p className="field-hint id-taken">
                            <svg viewBox="0 0 24 24" aria-hidden="true">
                              <circle cx="12" cy="12" r="9" />
                              <path d="M12 7.5v5.2M12 16.2v.1" />
                            </svg>
                            {idCheck.message}
                          </p>
                        ) : (
                          <p className="field-hint">
                            {['Exness', 'Neex'].includes(form.platform)
                              ? 'The MT5 account number on your trading terminal — not your login email.'
                              : 'The UID shown in your exchange profile.'}{' '}
                            One account can belong to one member only — the same number cannot be
                            registered twice, on any platform.
                          </p>
                        )}
                      </div>
                    )}
                  </>
                )}

                <div className="form-section">
                  <span>Security</span>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label>Password</label>
                    <input
                      type="password"
                      placeholder="At least 6 characters"
                      value={form.password}
                      onChange={(e) => set('password', e.target.value)}
                      required
                      autoComplete="new-password"
                    />
                    {form.password && (
                      <>
                        <div className={`pw-meter l${pwLevel}`}>
                          <i />
                          <i />
                          <i />
                        </div>
                        <p className="pw-hint">
                          {pwLevel === 1
                            ? 'Weak — add a few more characters'
                            : pwLevel === 2
                              ? 'Good — mix in a number or symbol'
                              : 'Strong password'}
                        </p>
                      </>
                    )}
                  </div>
                  <div className="form-group">
                    <label>Confirm Password</label>
                    <input
                      type="password"
                      placeholder="Repeat password"
                      value={form.confirmPassword}
                      onChange={(e) => set('confirmPassword', e.target.value)}
                      required
                      autoComplete="new-password"
                    />
                    {form.confirmPassword && form.password !== form.confirmPassword && (
                      <p className="pw-hint">Passwords do not match yet</p>
                    )}
                  </div>
                </div>

                <button
                  className="btn btn-primary btn-block"
                  style={{ marginTop: 12 }}
                  disabled={loading}
                >
                  {loading ? (
                    <span className="spinner" />
                  ) : (
                    <>
                      Create account
                      <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true">
                        <path
                          d="M5 12h13m-5.5-5.5L18 12l-5.5 5.5"
                          fill="none"
                          stroke="currentColor"
                          strokeWidth="2"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </>
                  )}
                </button>
              </form>

              <p className="auth-trust">
                <svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
                  <path
                    d="M12 3.2 19 6v5.6c0 4.3-3 7.4-7 9.2-4-1.8-7-4.9-7-9.2V6l7-2.8Z"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinejoin="round"
                  />
                  <path
                    d="M8.8 12.1l2.2 2.2 4.2-4.3"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="1.7"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
                {memberType === 'existing'
                  ? 'Your trading ID is checked by an admin — usually the same day.'
                  : 'An admin reviews every new member before the group links open.'}
              </p>

              <p className="modal-switch">
                Already have an account? <button onClick={() => setMode('signin')}>Sign In</button>
              </p>
            </>
          )}
        </div>
      </div>
      </div>
    </div>
  );
}
