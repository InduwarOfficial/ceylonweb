import './globals.css';
import { Inter } from 'next/font/google';
import MarketTint from '../components/MarketTint';
import SectionMotion from '../components/SectionMotion';
import CardTapFX from '../components/CardTapFX';
import RouteFade from '../components/RouteFade';

// Self-hosted by Next.js: no external request, no render-blocking <link>,
// and the file is cached by the CDN with the rest of the app.
const inter = Inter({
  subsets: ['latin'],
  weight: ['300', '400', '500', '600', '700'],
  display: 'swap',
  variable: '--font-inter',
});

export const metadata = {
  title: 'CeylonTraders — Forex & Crypto Trading Community',
  description:
    'CeylonTraders is a trusted trading community built around Exness, Neex, Mexc and Weex. Quality signals, expert support and a members-only group.',
  keywords: [
    'CeylonTraders',
    'Forex',
    'Trading',
    'Exness',
    'Neex',
    'Mexc',
    'Weex',
    'Sri Lanka',
    'Affiliate',
  ],
  openGraph: {
    title: 'CeylonTraders — Forex & Crypto Trading Community',
    description:
      'Quality signals, expert support and a members-only group. Exness · Neex · Mexc · Weex.',
    siteName: 'CeylonTraders',
    type: 'website',
  },
  robots: { index: true, follow: true },
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#ffffff',
};

export default function RootLayout({ children }) {
  return (
    <html lang="en" className={inter.variable}>
      <body>
        <div className="site-backdrop" aria-hidden="true">
          <span className="sb-blob b1" />
          <span className="sb-blob b2" />
          <span className="sb-blob b3" />
          <span className="sb-blob b4" />
        </div>
        <MarketTint />
        <SectionMotion />
        <CardTapFX />
        <div className="site-shell">
          <RouteFade>{children}</RouteFade>
        </div>
      </body>
    </html>
  );
}
