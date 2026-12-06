import Link from 'next/link';
import { SocialRow, SOCIALS } from './SocialIcons';

export default function Footer() {
  return (
    <footer className="footer">
      <div className="container">
        <div className="footer-grid">
          <div>
            <Link href="/" className="logo" style={{ marginBottom: 16 }}>
              <span className="logo-mark">CT</span>
              <span>Ceylon<span className="gold-text">Traders</span></span>
            </Link>
            <p style={{ maxWidth: 320 }}>
              ශ්‍රී ලංකාවේ Forex සහ Crypto Traders ලා සඳහා විශ්වාසදායක Community එකක්. Quality Signals, Expert Support සහ Profit කරන Members ලා.
            </p>
            <SocialRow />
          </div>
          <div>
            <h4>Quick Links</h4>
            <Link href="/#home">Home</Link>
            <Link href="/#platforms">Platforms</Link>
            <Link href="/#why">Why Us</Link>
            <Link href="/#feedback">Feedback</Link>
            <Link href="/contact">Contact</Link>
          </div>
          <div>
            <h4>Platforms</h4>
            <a href="https://www.exness.com" target="_blank" rel="noreferrer">Exness</a>
            <a href="https://www.neex.com" target="_blank" rel="noreferrer">Neex</a>
            <a href="https://www.mexc.com" target="_blank" rel="noreferrer">Mexc</a>
            <a href="https://www.weex.com" target="_blank" rel="noreferrer">Weex</a>
          </div>
          <div>
            <h4>Contact</h4>
            <a href={SOCIALS.telegram} target="_blank" rel="noreferrer">✈️ Telegram: @CeylonTraders18</a>
            <a href={SOCIALS.whatsapp1} target="_blank" rel="noreferrer">📱 WhatsApp: +94 72 266 0999</a>
            <a href={SOCIALS.whatsapp2} target="_blank" rel="noreferrer">📱 WhatsApp: +94 76 736 9158</a>
            <a href={SOCIALS.email}>📧 ceylontraders379@gmail.com</a>
          </div>
        </div>
        <div className="footer-bottom">
          © {new Date().getFullYear()} CeylonTraders. All rights reserved. | Trading වල අවදානමක් තියෙනවා — වගකීමෙන් Trade කරන්න.
        </div>
      </div>
    </footer>
  );
}
