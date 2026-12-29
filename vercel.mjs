// Vercel reads this while building. BACKEND_URL is set in Vercel for each environment.
// The browser only ever talks to this site; Vercel passes /api on, so the sign-in cookie works everywhere.
function backend() {
  const value = process.env.BACKEND_URL?.trim();
  if (!value) throw new Error('Set BACKEND_URL in Vercel (Settings > Environment Variables), for example https://my-backend.vercel.app');
  const url = URL.canParse(value) ? new URL(value) : null;
  if (url?.protocol !== 'https:' || url.pathname !== '/' || url.search) throw new Error(`BACKEND_URL must be like https://my-backend.vercel.app, without /api. It is "${value}".`);
  return url.origin;
}

export const config = {
  framework: 'vite',
  rewrites: [
    { source: '/api/:path*', destination: `${backend()}/api/:path*` },
    { source: '/(.*)', destination: '/index.html' },
  ],
  headers: [{
    source: '/(.*)',
    headers: [
      { key: 'Content-Security-Policy', value: "default-src 'self'; img-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'self'" },
      { key: 'X-Content-Type-Options', value: 'nosniff' },
      { key: 'Referrer-Policy', value: 'no-referrer' },
    ],
  }],
};
