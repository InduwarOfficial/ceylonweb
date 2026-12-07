import Link from 'next/link';
import { SocialRow, SOCIALS, FacebookIcon, WhatsAppIcon } from './SocialIcons';

/* ------------------------------------------------------------------
   Designer credit — change these two links to point at Induwara's
   own profiles. Everything else on the site is untouched.
------------------------------------------------------------------ */
export const DESIGNER = {
  name: 'Induwara Thathsara',
  facebook: SOCIALS.facebook,
  whatsapp: SOCIALS.whatsapp2,
};

const PLATFORM_LINKS = [
  { name: 'Exness', url: 'https://www.exness.com' },
  { name: 'Neex', url: 'https://www.neex.com' },
  { name: 'Binance', url: 'https://www.binance.com' },
  { name: 'Mexc', url: 'https://www.mexc.com' },
  { name: 'Weex', url: 'https://www.weex.com' },
];

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link href="/" className="logo">
              <span className="logo-mark">CT</span>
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

          <div>
            <h4>Contact</h4>
            <a href={SOCIALS.telegram} target="_blank" rel="noreferrer">
              Telegram — @CeylonTraders18
            </a>
            <a href={SOCIALS.whatsapp1} target="_blank" rel="noreferrer">
              WhatsApp — +94 72 266 0999
            </a>
            <a href={SOCIALS.whatsapp2} target="_blank" rel="noreferrer">
              WhatsApp — +94 76 736 9158
            </a>
            <a href={SOCIALS.email}>ceylontraders379@gmail.com</a>
            <Link href="/contact">Send a message →</Link>
          </div>
        </div>

        <div className="footer-bottom">
          <div className="credit-row">
            <span>© {new Date().getFullYear()} CeylonTraders. All rights reserved.</span>

            <span className="credit-sep" aria-hidden="true" />

            <span className="credit-made">
              Designed by{' '}
              <b>{DESIGNER.name}</b>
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
          <p className="footer-risk">Trading involves significant risk. Trade responsibly.</p>
        </div>
      </div>
    </footer>
  );
}
