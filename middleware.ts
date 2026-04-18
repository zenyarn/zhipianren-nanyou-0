import { NextRequest, NextResponse } from 'next/server';

import { AUTH_COOKIE_NAME, verifySessionToken } from '@/lib/session-token';

function buildLoginRedirect(request: NextRequest) {
  const loginUrl = new URL('/login', request.url);
  const redirectTo = `${request.nextUrl.pathname}${request.nextUrl.search}`;
  loginUrl.searchParams.set('redirect', redirectTo);
  return loginUrl;
}

export async function middleware(request: NextRequest) {
  const token = request.cookies.get(AUTH_COOKIE_NAME)?.value;
  const { pathname } = request.nextUrl;

  if (!token) {
    if (pathname.startsWith('/chat')) {
      return NextResponse.redirect(buildLoginRedirect(request));
    }

    return NextResponse.next();
  }

  try {
    await verifySessionToken(token);

    if (pathname === '/login' || pathname === '/register') {
      return NextResponse.redirect(new URL('/', request.url));
    }

    return NextResponse.next();
  } catch {
    const response =
      pathname.startsWith('/chat')
        ? NextResponse.redirect(buildLoginRedirect(request))
        : NextResponse.next();

    response.cookies.delete(AUTH_COOKIE_NAME);
    return response;
  }
}

export const config = {
  matcher: ['/chat/:path*', '/login', '/register'],
};
