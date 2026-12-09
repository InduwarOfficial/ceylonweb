'use client';
import Logo from './Logo';
import { useState } from 'react';
import Link from 'next/link';
import { SocialRow, FacebookIcon, WhatsAppIcon } from './SocialIcons';
import { PLATFORM_NAMES, platformUrl } from '../lib/platformLinks';
import { DESIGNER } from '../lib/designer';

/* Designer credit — the links live in one place so the live-chat panel
   can use exactly the same profile. */
export { DESIGNER };

const PLATFORM_LINKS = PLATFORM_NAMES.map((name) => ({ name, url: platformUrl(name) }));

const NAV_LINKS = [
  { label: 'Home', href: '/#home' },
  { label: 'Platforms', href: '/#platforms' },
  { label: 'Analysis', href: '/analysis' },
  { label: 'Lessons', href: '/lessons' },
  { label: 'PDF library', href: '/pdfs' },
  { label: 'Events', href: '/#events' },
  { label: 'Why us', href: '/#why' },
  { label: 'Feedback', href: '/#feedback' },
  { label: 'FAQ', href: '/#faq' },
  { label: 'Contact', href: '/contact' },
];

export default function Footer() {
  const [creditOpen, setCreditOpen] = useState(false);

  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link href="/" className="logo">
              <Logo size="footer" />
              <span>CeylonTraders</span>
            </Link>
            <p style={{ maxWidth: 300 }}>
              A trusted trading community for Forex and Crypto traders. Quality signals, expert
              support and a members-only group.
            </p>
            <SocialRow />
          </div>

          <div className="foot-col">
            <h4 className="foot-h">
              <span>Navigation</span>
              <i aria-hidden="true" />
            </h4>
            <ul className="foot-list">
              {NAV_LINKS.map((l) => (
                <li key={l.label}>
                  <Link href={l.href}>
                    <span className="foot-mark" aria-hidden="true" />
                    {l.label}
                    <svg className="foot-go" viewBox="0 0 16 16" aria-hidden="true">
                      <path
                        d="M5.5 10.5 10.5 5.5M6.6 5.5h3.9v3.9"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="foot-col">
            <h4 className="foot-h">
              <span>Platforms</span>
              <i aria-hidden="true" />
            </h4>
            <ul className="foot-list foot-list-out">
              {PLATFORM_LINKS.map((p) => (
                <li key={p.name}>
                  <a href={p.url} target="_blank" rel="noreferrer noopener">
                    <span className="foot-logo">
                      <img
                        src={`/logos/${p.name.toLowerCase()}.png`}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        onError={(e) => {
                          e.currentTarget.parentElement.style.display = 'none';
                        }}
                      />
                    </span>
                    {p.name}
                    <svg className="foot-go" viewBox="0 0 16 16" aria-hidden="true">
                      <path
                        d="M5.5 10.5 10.5 5.5M6.6 5.5h3.9v3.9"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.4"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </a>
                </li>
              ))}
            </ul>
          </div>

        </div>

        <div className="footer-bottom">
          <div className="credit-row">
            <span>© {new Date().getFullYear()} CeylonTraders. All rights reserved.</span>

            <span className="credit-sep" aria-hidden="true" />

            <span className={`credit-made${creditOpen ? ' is-open' : ''}`}>
              <button
                type="button"
                className="credit-name"
                onClick={() => setCreditOpen((v) => !v)}
                aria-expanded={creditOpen}
                aria-label={`Show social profiles of ${DESIGNER.name}`}
              >
                Designed by <b>{DESIGNER.name}</b>
              </button>
              <a
                className="credit-icon"
                href={DESIGNER.facebook}
                target="_blank"
                rel="noreferrer noopener"
                title={`${DESIGNER.name} on Facebook`}
                aria-label={`${DESIGNER.name} on Facebook`}
              >
                <FacebookIcon />
              </a>
              <a
                className="credit-icon"
                href={DESIGNER.whatsapp}
                target="_blank"
                rel="noreferrer noopener"
                title={`${DESIGNER.name} on WhatsApp`}
                aria-label={`${DESIGNER.name} on WhatsApp`}
              >
                <WhatsAppIcon />
              </a>
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
}
