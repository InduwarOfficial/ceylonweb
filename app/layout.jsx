import './globals.css';

export const metadata = {
  title: 'CeylonTraders — Forex & Crypto Trading Community Sri Lanka',
  description:
    'CeylonTraders — ශ්‍රී ලංකාවේ Forex සහ Crypto Traders ලා සඳහා විශ්වාසදායක Community එකක්. Exness, Neex, Mexc, Weex Platforms. Quality Signals, Expert Support, Profit කරන Members ලා.',
};

export default function RootLayout({ children }) {
  return (
    <html lang="si">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700;800;900&display=swap"
          rel="stylesheet"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
