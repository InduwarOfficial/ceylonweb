/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  productionBrowserSourceMaps: false,

  // The brand art, platform logos and section media never change name, so the
  // browser and the CDN can keep them for a year instead of re-checking.

  async headers() {
    return [
      // Admin + auth answers depend on a cookie: they must never be cached at
      // the edge, otherwise a stale "settings OK" can sit next to a fresh 401.
      {
        source: '/api/admin/:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, max-age=0' },
        ],
      },
      {
        source: '/api/auth/:path*',
        headers: [
          { key: 'Cache-Control', value: 'no-store, no-cache, must-revalidate, max-age=0' },
        ],
      },
      // static brand assets
      {
        source: '/:dir(logos|media|images)/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, stale-while-revalidate=86400' },
        ],
      },
      // the self-hosted font files Next fingerprints for us
      {
        source: '/_next/static/:path*',
        headers: [
          { key: 'Cache-Control', value: 'public, max-age=31536000, immutable' },
        ],
      },
      // every page is fine to preview-then-revalidate at the edge
      {
        source: '/:path*',
        headers: [{ key: 'X-DNS-Prefetch-Control', value: 'on' }],
      },
    ];
  },
};

module.exports = nextConfig;
