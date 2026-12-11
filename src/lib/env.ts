/** Configuración centralizada. Ver `.env.example`. */

export const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
export const SUPABASE_ANON_KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

/** Si Supabase no está configurado, la app usa el modo local (archivo JSON). */
export const isSupabase = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const STORAGE_BUCKET = process.env.SUPABASE_STORAGE_BUCKET || 'resource-media';

/** Único correo con acceso al panel. */
export const ADMIN_EMAIL = (process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
export const ADMIN_NAME = process.env.ADMIN_NAME || 'Steven';

/** Solo modo local: contraseña del administrador y secreto para firmar la cookie. */
export const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD ?? '';
export const AUTH_SECRET = process.env.AUTH_SECRET ?? '';

/** URL pública donde vive la app, p. ej. https://recursos.monetize.com */
export function siteUrl(): string {
  const raw =
    process.env.SITE_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    (process.env.VERCEL_PROJECT_PRODUCTION_URL ? `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL}` : '') ||
    'http://localhost:3000';
  return raw.replace(/\/+$/, '');
}

export const isAdminEmail = (email: string | null | undefined) =>
  !!email && !!ADMIN_EMAIL && email.trim().toLowerCase() === ADMIN_EMAIL;
