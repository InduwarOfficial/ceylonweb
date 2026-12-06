'use client';
import { useState } from 'react';
import Link from 'next/link';

export default function Navbar({ onRegister, onSignIn }) {
  const [open, setOpen] = useState(false);

  const close = () => setOpen(false);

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
        </div>
      </nav>

      <div className="nav-actions">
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
        <button className="nav-toggle" onClick={() => setOpen(!open)} aria-label="Menu" aria-expanded={open}>
          {open ? '✕' : '☰'}
        </button>
      </div>
    </header>
  );
}
