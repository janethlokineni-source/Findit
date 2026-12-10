import { NextRequest, NextResponse } from 'next/server';
import { verifySessionJwt } from '@/lib/jwt';

const COOKIE_NAME = 'findit_session';
const PUBLIC_PAGES = ['/login', '/signup', '/forgot-password'];

export async function middleware(req: NextRequest) {
  const { pathname, search } = req.nextUrl;

  // Allow static assets & Next internals
  if (
    pathname.startsWith('/_next') ||
    pathname.startsWith('/api/auth') ||
    pathname === '/manifest.json' ||
    pathname === '/icon.svg' ||
    pathname === '/favicon.ico'
  ) {
    return NextResponse.next();
  }

  const token = req.cookies.get(COOKIE_NAME)?.value || '';
  const user = token ? await verifySessionJwt(token) : null;

  const isPublicPage = PUBLIC_PAGES.includes(pathname);

  // Root "/" redirects based on auth state
  if (pathname === '/') {
    const dest = user ? '/dashboard' : '/login';
    return NextResponse.redirect(new URL(dest, req.url));
  }

  // Logged-in user visiting /login or /signup -> redirect to /dashboard
  if (user && (pathname === '/login' || pathname === '/signup')) {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  // Protected API routes -> 401 if unauthenticated
  if (pathname.startsWith('/api/')) {
    if (!user) {
      return NextResponse.json({ error: 'Authentication required' }, { status: 401 });
    }
    if (pathname.startsWith('/api/admin') && user.role !== 'admin') {
      return NextResponse.json({ error: 'Admin access required' }, { status: 403 });
    }
    return NextResponse.next();
  }

  // Protected pages -> redirect to /login?next=...
  if (!user && !isPublicPage) {
    const loginUrl = new URL('/login', req.url);
    const nextPath = pathname + search;
    if (nextPath && nextPath !== '/dashboard') {
      loginUrl.searchParams.set('next', nextPath);
    }
    return NextResponse.redirect(loginUrl);
  }

  // Admin page restricted to admin role
  if (user && pathname.startsWith('/admin') && user.role !== 'admin') {
    return NextResponse.redirect(new URL('/dashboard', req.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
