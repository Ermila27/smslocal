import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  let supabaseResponse = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          supabaseResponse = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  const { data: { user } } = await supabase.auth.getUser();

  /* ---- Not authenticated ---- */
  if (!user) {
    if (pathname === '/login') {
      return supabaseResponse;
    }

    const url = new URL('/login', request.url);
    url.searchParams.set('redirect', pathname);
    return NextResponse.redirect(url);
  }

  /* ---- Authenticated ---- */

  const { data: staff } = await supabase
    .from('staff')
    .select('must_change_password, role')
    .eq('user_id', user.id)
    .single();

  /* Already on login → redirect to workspace */
  if (pathname === '/login') {
    const dest = staff?.must_change_password ? '/change-password' : '/admin';
    return NextResponse.redirect(new URL(dest, request.url));
  }

  /* Enforce must_change_password — allow only /change-password */
  if (staff?.must_change_password && pathname !== '/change-password') {
    return NextResponse.redirect(new URL('/change-password', request.url));
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    '/admin/:path*',
    '/teacher/:path*',
    '/registrar/:path*',
    '/login',
    '/change-password',
  ],
};
