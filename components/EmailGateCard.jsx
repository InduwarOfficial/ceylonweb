'use client';
import { useState } from 'react';

/*
  ROUND 60 — the card a member sees instead of the lessons / PDF grid when their
  email is not confirmed yet.

  It does the whole job in one place: send a fresh 6 digit code, take the code,
  confirm it, and then let the page reload the library.
*/
export default function EmailGateCard({ email, onVerified, what = 'lessons' }) {
  const [code, setCode] = useState('');
  const [busy, setBusy] = useState('');
  const [note, setNote] = useState({ type: '', text: '' });

  const send = async () => {
    setBusy('send');
    setNote({ type: '', text: '' });
    try {
      const res = await fetch('/api/member/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'send' }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNote({
          type: 'bad',
          text: data.email_failed
            ? `${data.error} Ask the admin to open Admin → Email and press Send test, then try again.`
            : data.error || 'Could not send the code.',
        });
        return;
      }
      setNote({ type: 'ok', text: data.message || 'Code sent — check your inbox.' });
    } catch {
      setNote({ type: 'bad', text: 'Could not send the code.' });
    } finally {
      setBusy('');
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    const digits = code.replace(/\D/g, '').slice(0, 6);
    if (digits.length !== 6) {
      setNote({ type: 'bad', text: 'Type all 6 digits of the code.' });
      return;
    }
    setBusy('check');
    setNote({ type: '', text: '' });
    try {
      const res = await fetch('/api/member/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'check', code: digits }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setNote({ type: 'bad', text: data.error || 'That code is not right.' });
        return;
      }
      setNote({ type: 'ok', text: data.message || 'Email verified.' });
      setCode('');
      onVerified?.();
    } catch {
      setNote({ type: 'bad', text: 'Could not verify right now.' });
    } finally {
      setBusy('');
    }
  };

  return (
    <div className="les-lock gate-lock">
      <span className="les-lock-icon" aria-hidden="true">
        <svg
          viewBox="0 0 24 24"
          width="22"
          height="22"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <rect x="5" y="10.5" width="14" height="9.5" rx="2.5" />
          <path d="M8.5 10.5V8a3.5 3.5 0 1 1 7 0v2.5" />
        </svg>
      </span>
      <b>Confirm your email to open the {what}.</b>
      <p>
        For your safety we only open the lesson library and the PDF library to members whose email
        is confirmed. Type the 6 digit code we sent to{' '}
        <strong>{email || 'your email address'}</strong> — it takes one minute.
      </p>

      <form className="gate-form" onSubmit={submit}>
        <input
          className="dash-verify-code"
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
          inputMode="numeric"
          autoComplete="one-time-code"
          placeholder="000000"
          aria-label="The 6 digit code from your email"
        />
        <button className="btn btn-primary btn-sm" disabled={!!busy}>
          {busy === 'check' ? <span className="spinner" /> : 'Verify email'}
        </button>
      </form>

      <div className="gate-actions">
        <button
          type="button"
          className="btn btn-glass btn-sm"
          onClick={send}
          disabled={!!busy}
        >
          {busy === 'send' ? <span className="spinner" /> : 'Send a new code'}
        </button>
      </div>

      {note.text && <p className={`gate-note ${note.type === 'ok' ? 'is-ok' : 'is-bad'}`}>{note.text}</p>}
    </div>
  );
}
