import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

export function middleware(request: NextRequest) {
  const superToken = request.cookies.get('super_token')?.value;
  const churchToken = request.cookies.get('church_token')?.value || request.cookies.get('token')?.value;
  const { pathname } = request.nextUrl;

  // 1. Super Admin login route
  if (pathname === '/admin/login') {
    if (superToken) {
      return NextResponse.redirect(new URL('/admin', request.url));
    }
    return NextResponse.next();
  }

  // 2. Super Admin protected routes: /admin, /churches, /users, /media, /feedback, /legal, /notifications
  const isSuperRoute =
    pathname.startsWith('/admin') ||
    pathname.startsWith('/churches') ||
    pathname.startsWith('/users') ||
    pathname.startsWith('/media') ||
    pathname.startsWith('/feedback') ||
    pathname.startsWith('/legal') ||
    pathname.startsWith('/notifications');

  if (isSuperRoute) {
    if (!superToken) {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }
    return NextResponse.next();
  }

  // 3. Church Admin login route
  if (pathname === '/login') {
    if (churchToken) {
      return NextResponse.redirect(new URL('/dashboard', request.url));
    }
    return NextResponse.next();
  }

  // 4. Church Admin protected routes (e.g. /dashboard, /sermons, /giving, etc.)
  // Accessible by Church Admin (with churchToken) or Super Admin (with superToken when inspecting church)
  const isChurchRoute =
    pathname.startsWith('/dashboard') ||
    pathname.startsWith('/sermons') ||
    pathname.startsWith('/giving') ||
    pathname.startsWith('/prayer') ||
    pathname.startsWith('/community') ||
    pathname.startsWith('/events') ||
    pathname.startsWith('/devotionals') ||
    pathname.startsWith('/bible') ||
    pathname.startsWith('/watch-live') ||
    pathname.startsWith('/history') ||
    pathname.startsWith('/contact-mission') ||
    pathname.startsWith('/sunday-service') ||
    pathname.startsWith('/api-keys');

  if (isChurchRoute) {
    if (!churchToken && !superToken) {
      return NextResponse.redirect(new URL('/login', request.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/churches/:path*',
    '/users/:path*',
    '/media/:path*',
    '/feedback/:path*',
    '/legal/:path*',
    '/notifications/:path*',
    '/dashboard/:path*',
    '/sermons/:path*',
    '/giving/:path*',
    '/prayer/:path*',
    '/community/:path*',
    '/events/:path*',
    '/devotionals/:path*',
    '/bible/:path*',
    '/watch-live/:path*',
    '/history/:path*',
    '/contact-mission/:path*',
    '/sunday-service/:path*',
    '/api-keys/:path*',
    '/login',
  ],
};
