import type { NextConfig } from 'next';
const config: NextConfig = {
  serverExternalPackages: ['pdfmake', 'exceljs'],
  outputFileTracingIncludes: {
    '/survey-form/dashboard/export': [
      './node_modules/pdfmake/fonts/Roboto/*.ttf',
    ],
  },
  poweredByHeader: false,
  devIndicators: false,
  transpilePackages: ['firebase-admin', 'jose', 'jwks-rsa'],
  turbopack: { root: process.cwd() },
  async rewrites() {
    const domain = process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN;
    if (
      !process.env.NEXT_PUBLIC_SAFARI_AUTH_HOST ||
      !domain ||
      !/^[a-z0-9-]+\.firebaseapp\.com$/.test(domain)
    )
      return [];
    return [
      {
        source: '/__/auth/:path*',
        destination: 'https://' + domain + '/__/auth/:path*',
      },
    ];
  },
  async headers() {
    return [
      {
        source: '/((?!__/auth/).*)',
        headers: [
          { key: 'X-Content-Type-Options', value: 'nosniff' },
          { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
          { key: 'X-Frame-Options', value: 'DENY' },
          {
            key: 'Content-Security-Policy',
            value:
              "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'",
          },
        ],
      },
      {
        source: '/__/auth/:path*',
        headers: [
          { key: 'Cache-Control', value: 'private, no-store' },
          { key: 'Referrer-Policy', value: 'no-referrer' },
        ],
      },
      {
        source: '/api/:path*',
        headers: [{ key: 'Cache-Control', value: 'no-store' }],
      },
    ];
  },
};
export default config;
