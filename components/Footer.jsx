'use client';
import Logo from './Logo';
import { useState } from 'react';
import Link from 'next/link';
import { SocialRow, FacebookIcon, WhatsAppIcon } from './SocialIcons';

/* ------------------------------------------------------------------
   Designer credit — change these two links to point at Induwara's
   own profiles. Everything else on the site is untouched.
------------------------------------------------------------------ */
export const DESIGNER = {
  name: 'Induwara Thathsara',
  facebook: 'https://www.facebook.com/profile.php?id=61595473522949',
  whatsapp:
    'https://wa.me/94764247716?text=Hey%20I%20am%20From%20Ceylon%20Traders%20Website',
};

const PLATFORM_LINKS = [
  { name: 'Exness', url: 'https://www.exness.com' },
  { name: 'Neex', url: 'https://www.neex.com' },
  { name: 'Binance', url: 'https://www.binance.com' },
  { name: 'Mexc', url: 'https://www.mexc.com' },
  { name: 'Weex', url: 'https://www.weex.com' },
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

          <div>
            <h4>Navigation</h4>
            <Link href="/#home">Home</Link>
            <Link href="/#platforms">Platforms</Link>
            <Link href="/analysis">Analysis</Link>
            <Link href="/#why">Why Us</Link>
            <Link href="/#feedback">Feedback</Link>
            <Link href="/#faq">FAQ</Link>
            <Link href="/contact">Contact</Link>
          </div>

          <div>
            <h4>Platforms</h4>
            {PLATFORM_LINKS.map((p) => (
              <a key={p.name} href={p.url} target="_blank" rel="noreferrer noopener">
                {p.name}
              </a>
            ))}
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
