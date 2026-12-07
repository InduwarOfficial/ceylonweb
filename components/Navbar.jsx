'use client';
import { useState, useEffect } from 'react';
import Link from 'next/link';

export default function Navbar({ onRegister, onSignIn }) {
  const [open, setOpen] = useState(false);
  const [member, setMember] = useState(null);

  const close = () => setOpen(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.member) setMember(d.member);
      })
      .catch(() => {});
  }, []);

  return (
    <header className="navbar">
      <Link href="/" className="logo" onClick={close}>
        <span className="logo-mark">CT</span>
        <span>CeylonTraders</span>
      </Link>

      <nav className={`nav-links ${open ? 'open' : ''}`}>
        <Link href="/#home" onClick={close}>
          Home
        </Link>
        <Link href="/#platforms" onClick={close}>
          Platforms
        </Link>
        <Link href="/analysis" onClick={close}>
          Analysis
        </Link>
        <Link href="/#why" onClick={close}>
          Why Us
        </Link>
        <Link href="/#feedback" onClick={close}>
          Feedback
        </Link>
        <Link href="/contact" onClick={close}>
          Contact
        </Link>

        <div className="nav-mobile-actions">
          {member ? (
            <>
              <span className="nav-member">{member.name.split(' ')[0]}</span>
              <Link href="/dashboard" className="btn btn-primary btn-sm" onClick={close}>
                Dashboard
              </Link>
            </>
          ) : (
            <>
              <button
                className="btn btn-glass btn-sm"
                onClick={() => {
                  close();
                  onSignIn();
                }}
              >
                Sign In
              </button>
              <button
                className="btn btn-primary btn-sm"
                onClick={() => {
                  close();
                  onRegister();
                }}
              >
                Register
              </button>
            </>
          )}
        </div>
      </nav>

      <div className="nav-actions">
        {member ? (
          <>
            <span className="nav-member">
              <i />
              {member.name.split(' ')[0]}
            </span>
            <Link href="/dashboard" className="btn btn-primary btn-sm">
              Dashboard
            </Link>
          </>
        ) : (
          <>
            <button
              className="btn btn-glass btn-sm"
              onClick={() => {
                close();
                onSignIn();
              }}
            >
              Sign In
            </button>
            <button
              className="btn btn-primary btn-sm"
              onClick={() => {
                close();
                onRegister();
              }}
            >
              Register
            </button>
          </>
        )}
        <button className="nav-toggle" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
          {open ? '✕' : '☰'}
        </button>
      </div>
    </header>
  );
}
