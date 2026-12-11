import 'server-only';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ADMIN_EMAIL, ADMIN_NAME, ADMIN_PASSWORD, AUTH_SECRET, isAdminEmail, isSupabase } from './env';
import { SESSION_COOKIE, SESSION_TTL_S, signSession, verifySession } from './session-token';
import { supabaseSession } from './supabase/server';

export type Admin = { email: string; name: string };

const isProd = process.env.NODE_ENV === 'production';

/** Credenciales del modo local. En desarrollo hay valores por defecto. */
export function localCredentials() {
  const email = ADMIN_EMAIL || (isProd ? '' : 'admin@monetize.local');
  const password = ADMIN_PASSWORD || (isProd ? '' : 'monetize');
  const secret = AUTH_SECRET || (isProd ? '' : 'dev-only-secret-change-me');
  return { email, password, secret, usingDevDefaults: !ADMIN_PASSWORD && !isProd };
}

export async function getAdmin(): Promise<Admin | null> {
  if (isSupabase) {
    const db = await supabaseSession();
    const { data } = await db.auth.getUser();
    const email = data.user?.email;
    return isAdminEmail(email) ? { email: email!, name: ADMIN_NAME } : null;
  }
  const { email, secret } = localCredentials();
  const store = await cookies();
  const who = await verifySession(store.get(SESSION_COOKIE)?.value, secret);
  return who && email && who === email ? { email: who, name: ADMIN_NAME } : null;
}

export async function requireAdmin(): Promise<Admin> {
  const admin = await getAdmin();
  if (!admin) redirect('/login');
  return admin;
}

function timingSafeEqual(a: string, b: string) {
  let diff = a.length ^ b.length;
  for (let i = 0; i < Math.max(a.length, b.length); i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

const INVALID = 'Correo o contraseña incorrectos.';

export async function signIn(rawEmail: string, password: string): Promise<{ error?: string }> {
  const email = rawEmail.trim().toLowerCase();
  if (!email || !password) return { error: 'Escribe tu correo y tu contraseña.' };

  if (isSupabase) {
    if (!ADMIN_EMAIL) return { error: 'Falta configurar ADMIN_EMAIL en el servidor.' };
    // No hay registro público: solo el correo del administrador puede entrar.
    if (!isAdminEmail(email)) return { error: INVALID };
    const db = await supabaseSession();
    const { error } = await db.auth.signInWithPassword({ email, password });
    return error ? { error: INVALID } : {};
  }

  const cred = localCredentials();
  if (!cred.email || !cred.password || !cred.secret)
    return { error: 'Falta configurar ADMIN_EMAIL, ADMIN_PASSWORD y AUTH_SECRET en el servidor.' };
  const ok = timingSafeEqual(email, cred.email) && timingSafeEqual(password, cred.password);
  if (!ok) return { error: INVALID };
  const store = await cookies();
  store.set(SESSION_COOKIE, await signSession(email, cred.secret), {
    httpOnly: true,
    sameSite: 'lax',
    secure: isProd,
    path: '/',
    maxAge: SESSION_TTL_S,
  });
  return {};
}

export async function signOut() {
  if (isSupabase) {
    const db = await supabaseSession();
    await db.auth.signOut();
    return;
  }
  (await cookies()).delete(SESSION_COOKIE);
}
