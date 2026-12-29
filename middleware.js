// Vercel runs this for every /api request and passes it on to the backend named in BACKEND_URL.
// The browser only ever talks to this site, so the sign-in cookie works everywhere.
import { rewrite } from '@vercel/functions/middleware';

export const config = { matcher: '/api/:path*' };

const problem = (error) => Response.json({ error }, { status: 500 });

export default function middleware(request) {
  const value = process.env.BACKEND_URL?.trim();
  if (!value) return problem('BACKEND_URL is not set in Vercel.');
  const backend = URL.canParse(value) ? new URL(value) : null;
  if (backend?.protocol !== 'https:' || backend.pathname !== '/') return problem('BACKEND_URL must look like https://my-backend.vercel.app, without /api.');
  const { pathname, search } = new URL(request.url);
  return rewrite(new URL(pathname + search, backend.origin));
}
