'use client';
import { useState } from 'react';
import Link from 'next/link';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import AuthModal from '../components/AuthModal';
import LiveChat from '../components/LiveChat';
import SectionBar from '../components/SectionBar';

export default function NotFound() {
  const [authOpen, setAuthOpen] = useState(false);
  const [authMode, setAuthMode] = useState('register');

  return (
    <>
      <Navbar
        onRegister={() => {
          setAuthMode('register');
          setAuthOpen(true);
        }}
        onSignIn={() => {
          setAuthMode('signin');
          setAuthOpen(true);
        }}
      />

      <section className="section notfound" style={{ paddingTop: 'calc(var(--nav-h) + 90px)' }}>
        <div className="container" style={{ textAlign: 'center' }}>
          <SectionBar label="404" meta="Page not found" />
          <div className="notfound-code" aria-hidden="true">
            404
          </div>
          <h2 className="section-title">This page took a wrong turn.</h2>
          <p className="section-sub" style={{ marginTop: 14 }}>
            The page you were looking for has moved or never existed. Everything else is still one
            tap away.
          </p>

          <div className="notfound-actions">
            <Link href="/" className="btn btn-primary">
              Back to home
            </Link>
            <Link href="/contact" className="btn btn-glass">
              Contact us
            </Link>
          </div>
        </div>
      </section>

      <Footer />
      <AuthModal open={authOpen} initialMode={authMode} onClose={() => setAuthOpen(false)} />
      <LiveChat />
    </>
  );
}
