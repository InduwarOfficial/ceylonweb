'use client';
import Logo from './Logo';
import { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

const NAV_ITEMS = [
  { label: 'Home', href: '/#home', id: 'home' },
  { label: 'Platforms', href: '/#platforms', id: 'platforms' },
  { label: 'Analysis', href: '/analysis', id: null },
  { label: 'Lessons', href: '/lessons', id: null },
  { label: 'PDF', href: '/pdfs', id: null },
  { label: 'Why Us', href: '/#why', id: 'why' },
  { label: 'Feedback', href: '/#feedback', id: 'feedback' },
  { label: 'Contact', href: '/contact', id: null },
  { label: 'Events', href: '/#events', id: 'events' },
];

export default function Navbar({ onRegister, onSignIn }) {
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const rowRef = useRef(null);
  const linkRefs = useRef([]);
  const [active, setActive] = useState(0);
  const [hover, setHover] = useState(-1);
  const [pill, setPill] = useState({ left: 0, width: 0, ready: false });
  const [member, setMember] = useState(null);
  const [admin, setAdmin] = useState(null);

  const close = () => setOpen(false);

  useEffect(() => {
    fetch('/api/auth/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.member) setMember(d.member);
      })
      .catch(() => {});
    // an admin looking at the live site gets one button: sign out
    fetch('/api/admin/me')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (d?.admin) setAdmin(d.admin);
      })
      .catch(() => {});
  }, []);

  async function adminSignOut() {
    try {
      await fetch('/api/admin/logout', { method: 'POST' });
    } catch {
      /* ignore */
    }
    setAdmin(null);
    window.location.href = '/';
  }

  // which pill is lit: the hovered link, otherwise the current section
  const lit = hover >= 0 ? hover : active;

  useEffect(() => {
    const el = linkRefs.current[lit];
    if (!el) return;
    const left = el.offsetLeft;
    const { width } = el.getBoundingClientRect();
    setPill((p) => (p.left === left && p.width === width && p.ready ? p : { left, width, ready: true }));
  }, [lit, pathname, open]);

  // follow the page: the pill slides to whichever section is in view
  useEffect(() => {
    const onRoute = () => {
      if (pathname === '/') return;
      const idx = NAV_ITEMS.findIndex((it) => it.href === pathname);
      setActive(idx >= 0 ? idx : 0);
    };
    onRoute();
  }, [pathname]);

  useEffect(() => {
    if (pathname !== '/') return undefined;
    const sections = NAV_ITEMS.map((item, index) =>
      item.id ? document.getElementById(item.id) : null
    );
    if (!sections.some(Boolean)) return undefined;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const index = sections.indexOf(entry.target);
          if (index >= 0) setActive(index);
        });
      },
      { rootMargin: '-45% 0px -50% 0px', threshold: 0 }
    );
    sections.forEach((el) => el && observer.observe(el));
    return () => observer.disconnect();
  }, [pathname]);

  // a little elevation once the page moves, so the bar reads as a layer above
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 6);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <header className={`navbar${scrolled ? ' is-scrolled' : ''}`}>
      {/* the same pastel light as the Groups section bar, always running */}
      <span className="nav-strip" aria-hidden="true">
        <span className="nav-strip-run" />
      </span>
      <Link href="/" className="logo" onClick={close}>
        <Logo size="nav" />
      </Link>

      <nav
        ref={rowRef}
        className={`nav-links ${open ? 'open' : ''}`}
        onMouseLeave={() => setHover(-1)}
      >
        <span
          className={`nav-pill${pill.ready ? ' is-ready' : ''}`}
          aria-hidden="true"
          style={{ transform: `translateX(${pill.left}px)`, width: pill.width }}
        />

        {NAV_ITEMS.map((item, i) => (
          <Link
            key={item.label}
            href={item.href}
            ref={(el) => {
              linkRefs.current[i] = el;
            }}
            className={i === lit ? 'is-lit' : ''}
            onClick={() => {
              setActive(i);
              close();
              // Next updates the URL with pushState, which leaves :target
              // untouched — set the hash ourselves so the section can pulse.
              if (item.href.includes('#')) {
                const id = item.href.split('#')[1];
                // Next's pushState leaves :target alone, so the class does the
                // work and :target still covers a link opened from outside.
                setTimeout(() => {
                  const el = document.getElementById(id);
                  if (!el) return;
                  el.classList.remove('is-arrived');
                  void el.offsetWidth; // restart the animation
                  el.classList.add('is-arrived');
                  setTimeout(() => el.classList.remove('is-arrived'), 1700);
                }, 90);
              }
            }}
            onMouseEnter={() => setHover(i)}
            onFocus={() => setHover(i)}
          >
            {item.label}
          </Link>
        ))}

        <div className="nav-mobile-actions">
          {admin ? (
            <button className="btn btn-glass btn-sm" onClick={adminSignOut}>
              Sign out
            </button>
          ) : member ? (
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
        {admin ? (
          <button className="btn btn-glass btn-sm nav-admin-out" onClick={adminSignOut}>
            <svg viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
              <path
                d="M15 17.5V19a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h7a2 2 0 0 1 2 2v1.5M10.5 12H21m-3.5-3.5L21 12l-3.5 3.5"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
            Sign out
          </button>
        ) : member ? (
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
