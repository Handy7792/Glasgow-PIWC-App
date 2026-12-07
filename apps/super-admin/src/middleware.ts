import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { churchSiteUrl } from './lib/portal-urls';

export function middleware(request: NextRequest) {
  const superToken = request.cookies.get('super_token')?.value;
  const { pathname, search } = request.nextUrl;
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || request.nextUrl.host;
  // This site is for the platform super admin only; church admins sign in on
  // the church site. /church/... pages here are the super admin managing a church.
  const toChurchSite = (path: string) => NextResponse.redirect(`${churchSiteUrl(host)}${path}${search}`);

  if (pathname === '/') {
    return NextResponse.redirect(new URL('/admin', request.url));
  }

  // 1. Alias redirects for root /church and /charch
  if (pathname === '/church' || pathname === '/church/' || pathname === '/charch' || pathname === '/charch/') {
    return NextResponse.redirect(new URL('/church/dashboard', request.url));
  }

  // 2. Legacy root redirects to new namespaced structure
  if (pathname === '/login') {
    return NextResponse.redirect(new URL('/admin/login', request.url));
  }

  if (pathname === '/dashboard' || pathname === '/dashboard/') {
    return NextResponse.redirect(new URL(`/admin${search}`, request.url));
  }

  // Legacy church feature routes -> redirect to /church/...
  const churchPrefixes = [
    '/sermons',
    '/giving',
    '/prayer',
    '/community',
    '/events',
    '/devotionals',
    '/bible',
    '/watch-live',
    '/history',
    '/contact-mission',
    '/sunday-service',
  ];

  for (const prefix of churchPrefixes) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return NextResponse.redirect(new URL(`/church${pathname}${search}`, request.url));
    }
  }

  // Legacy platform super admin routes -> redirect to /admin/...
  const adminPrefixes = [
    '/churches',
    '/users',
    '/media',
    '/feedback',
    '/legal',
    '/notifications',
  ];

  for (const prefix of adminPrefixes) {
    if (pathname === prefix || pathname.startsWith(`${prefix}/`)) {
      return NextResponse.redirect(new URL(`/admin${pathname}${search}`, request.url));
    }
  }

  // Legacy /api-keys routing
  if (pathname === '/api-keys' || pathname.startsWith('/api-keys/')) {
    return NextResponse.redirect(new URL(`/admin${pathname}${search}`, request.url));
  }

  // 3. Super Admin Route Protection (/admin/...)
  if (pathname === '/admin/login') {
    if (superToken) {
      return NextResponse.redirect(new URL('/admin', request.url));
    }
    return NextResponse.next();
  }

  if (pathname.startsWith('/admin')) {
    if (!superToken) {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }
    return NextResponse.next();
  }

  // 4. Church Admin Route Protection (/church/... and /charch/...)
  const isChurchLogin = pathname === '/church/login' || pathname === '/charch/login';
  if (isChurchLogin) {
    return toChurchSite('/church/login');
  }

  const isChurchRoute = pathname.startsWith('/church') || pathname.startsWith('/charch');
  if (isChurchRoute) {
    if (!superToken) {
      return NextResponse.redirect(new URL('/admin/login', request.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    '/',
    '/admin/:path*',
    '/church/:path*',
    '/charch/:path*',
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
    '/charch',
    '/church',
  ],
};
