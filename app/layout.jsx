import './globals.css';
import MarketTint from '../components/MarketTint';
import CardTapFX from '../components/CardTapFX';
import RouteFade from '../components/RouteFade';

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
    <html lang="en">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>
        <div className="site-backdrop" aria-hidden="true">
          <span className="sb-blob b1" />
          <span className="sb-blob b2" />
          <span className="sb-blob b3" />
          <span className="sb-blob b4" />
        </div>
        <MarketTint />
        <CardTapFX />
        <div className="site-shell">
          <RouteFade>{children}</RouteFade>
        </div>
      </body>
    </html>
  );
}
