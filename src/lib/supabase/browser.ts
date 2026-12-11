import { createBrowserClient } from '@supabase/ssr';

/** Cliente de Supabase en el navegador (guarda la sesión en cookies que el servidor también lee). */
export const supabaseBrowser = () =>
  createBrowserClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!);
