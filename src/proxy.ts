import { NextResponse, type NextRequest } from 'next/server';
import { createServerClient } from '@supabase/ssr';
import { ADMIN_EMAIL, ADMIN_PASSWORD, AUTH_SECRET, SUPABASE_ANON_KEY, SUPABASE_URL, isAdminEmail, isSupabase } from './lib/env';
import { SESSION_COOKIE, verifySession } from './lib/session-token';

/**
 * Refresca la sesión y hace la primera barrera de acceso al panel.
 * La verificación definitiva se repite en el servidor (layout y acciones).
 */
export async function proxy(req: NextRequest) {
  let res = NextResponse.next({ request: req });
  let signedIn = false;

  if (isSupabase) {
    const db = createServerClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      cookies: {
        getAll: () => req.cookies.getAll(),
        setAll: (list) => {
          list.forEach(({ name, value }) => req.cookies.set(name, value));
          res = NextResponse.next({ request: req });
          list.forEach(({ name, value, options }) => res.cookies.set(name, value, options));
        },
      },
    });
    const { data } = await db.auth.getUser();
    signedIn = isAdminEmail(data.user?.email);
  } else {
    const prod = process.env.NODE_ENV === 'production';
    const secret = AUTH_SECRET || (prod ? '' : 'dev-only-secret-change-me');
    const email = ADMIN_EMAIL || (prod ? '' : 'admin@monetize.local');
    const who = await verifySession(req.cookies.get(SESSION_COOKIE)?.value, secret);
    signedIn = !!who && who === email && (!!ADMIN_PASSWORD || !prod);
  }

  const { pathname } = req.nextUrl;
  if (pathname.startsWith('/admin') && !signedIn) {
    return NextResponse.redirect(new URL('/login', req.url));
  }
  if (pathname === '/login' && signedIn) {
    return NextResponse.redirect(new URL('/admin', req.url));
  }
  return res;
}

export const config = {
  matcher: ['/admin/:path*', '/login'],
};
