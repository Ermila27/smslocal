import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';

/**
 * Middleware handles edge-level concerns (Authentication, Routing).
 * 
 * NOTE: Phase-based Business Logic is now handled by PageGuard and NavigationGuard.
 * We removed hard-coded blocks from here because Middleware lacks the context
 * of which year the administrator is currently managing.
 */

export function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // 1. Skip non-admin routes
  if (!pathname.startsWith('/admin')) {
    return NextResponse.next();
  }

  // 2. Allow everything else to pass to the Component Guards
  // Component guards (PageGuard) have access to the Zustand store and Supabase context,
  // making them the correct place for business lifecycle authorization.
  return NextResponse.next();
}

export const config = {
  matcher: [
    '/admin/:path*',
  ],
};