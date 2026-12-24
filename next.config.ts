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
  async headers() {
    return [
      {
        source: '/(.*)',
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
        source: '/api/:path*',
        headers: [{ key: 'Cache-Control', value: 'no-store' }],
      },
    ];
  },
};
export default config;
