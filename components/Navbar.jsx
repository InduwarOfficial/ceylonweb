'use client';
import { useState } from 'react';
import Link from 'next/link';

export default function Navbar({ onRegister, onSignIn }) {
  const [open, setOpen] = useState(false);

  return (
    <header className="navbar">
      <Link href="/" className="logo" onClick={() => setOpen(false)}>
        <span className="logo-mark">CT</span>
        <span>
          Ceylon<span className="gold-text">Traders</span>
        </span>
      </Link>

      <nav className={`nav-links ${open ? 'open' : ''}`}>
        <Link href="/#home" onClick={() => setOpen(false)}>Home</Link>
        <Link href="/#platforms" onClick={() => setOpen(false)}>Platforms</Link>
        <Link href="/#why" onClick={() => setOpen(false)}>Why Us</Link>
        <Link href="/#feedback" onClick={() => setOpen(false)}>Feedback</Link>
        <Link href="/contact" onClick={() => setOpen(false)}>Contact</Link>
      </nav>

      <div className="nav-actions">
        <button className="btn btn-glass btn-sm" onClick={() => { setOpen(false); onSignIn(); }}>
          Sign In
        </button>
        <button className="btn btn-gold btn-sm" onClick={() => { setOpen(false); onRegister(); }}>
          Register
        </button>
        <button className="nav-toggle" onClick={() => setOpen(!open)} aria-label="Menu">
          {open ? '✕' : '☰'}
        </button>
      </div>
    </header>
  );
}
