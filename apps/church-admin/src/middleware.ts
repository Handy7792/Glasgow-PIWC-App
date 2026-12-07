import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { superAdminSiteUrl } from './lib/portal-urls';

export function middleware(request: NextRequest) {
  const churchToken = request.cookies.get('church_token')?.value || request.cookies.get('token')?.value;
  const { pathname, search } = request.nextUrl;
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host') || request.nextUrl.host;
  // This site is for church admins only; the super admin has its own site.
  const toSuperAdminSite = (path: string) => NextResponse.redirect(`${superAdminSiteUrl(host)}${path}${search}`);

  // 1. Alias redirects for root /church and /charch
  if (pathname === '/church' || pathname === '/church/' || pathname === '/charch' || pathname === '/charch/') {
    return NextResponse.redirect(new URL('/church/dashboard', request.url));
  }

  // 2. Legacy root redirects to new namespaced structure
  if (pathname === '/login') {
    return NextResponse.redirect(new URL('/church/login', request.url));
  }

  if (pathname === '/dashboard' || pathname === '/dashboard/') {
    return NextResponse.redirect(new URL(`/church/dashboard${search}`, request.url));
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

  // Legacy platform super admin routes -> the super admin site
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
      return toSuperAdminSite(`/admin${pathname}`);
    }
  }

  // Legacy /api-keys routing
  if (pathname === '/api-keys' || pathname.startsWith('/api-keys/')) {
    return NextResponse.redirect(new URL(`/church${pathname}${search}`, request.url));
  }

  // 3. Super admin pages live on the super admin site
  if (pathname === '/admin' || pathname.startsWith('/admin/')) {
    return toSuperAdminSite(pathname);
  }

  // 4. Church Admin Route Protection (/church/... and /charch/...)
  const isChurchLogin = pathname === '/church/login' || pathname === '/charch/login';
  if (isChurchLogin) {
    if (churchToken) {
      return NextResponse.redirect(new URL('/church/dashboard', request.url));
    }
    return NextResponse.next();
  }

  const isChurchRoute = pathname.startsWith('/church') || pathname.startsWith('/charch');
  if (isChurchRoute) {
    if (!churchToken) {
      return NextResponse.redirect(new URL('/church/login', request.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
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
