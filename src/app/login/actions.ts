'use server';

import { redirect } from 'next/navigation';
import { signIn } from '@/lib/auth';
import { isAdminEmail, isSupabase, siteUrl } from '@/lib/env';
import { supabaseSession } from '@/lib/supabase/server';

export type LoginState = { error?: string; email?: string };

export async function loginAction(_prev: LoginState, form: FormData): Promise<LoginState> {
  const email = String(form.get('email') ?? '');
  const password = String(form.get('password') ?? '');
  const { error } = await signIn(email, password);
  if (error) return { error, email };
  redirect('/admin');
}

export type ResetState = { sent?: boolean; error?: string };

/** Envía el correo para crear o recuperar la contraseña (solo al administrador). */
export async function resetAction(_prev: ResetState, form: FormData): Promise<ResetState> {
  if (!isSupabase) return { error: 'La recuperación por correo solo está disponible con Supabase.' };
  const email = String(form.get('email') ?? '').trim().toLowerCase();
  if (!email) return { error: 'Escribe tu correo.' };
  // Misma respuesta exista o no el correo, para no revelar quién es el administrador.
  if (isAdminEmail(email)) {
    const db = await supabaseSession();
    const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: `${siteUrl()}/auth/nueva-clave` });
    if (error && /rate|seconds/i.test(error.message))
      return { error: 'Ya enviamos un correo hace poco. Espera unos minutos e inténtalo de nuevo.' };
    if (error) console.error('resetPasswordForEmail', error.message);
  }
  return { sent: true };
}
