import { NextResponse } from 'next/server';
import { repo } from '@/lib/repo';
import { RESERVED_SLUGS, cleanSlug, downloadHref } from '@/lib/resource';

// Se consulta en cada clic: si apagas la sección o cambias el enlace, aplica al instante.
export const dynamic = 'force-dynamic';

/**
 * Botón "Descargar guía": redirige al enlace guardado en el panel (p. ej. Google Drive)
 * para que nunca aparezca escrito en la página pública.
 */
export async function GET(req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const slug = cleanSlug(decodeURIComponent((await params).slug));
  const r = slug && !RESERVED_SLUGS.has(slug) ? await repo.getBySlug(slug) : null;
  const target = r?.toggles.download ? downloadHref(r.downloadUrl) : undefined;
  if (!target) {
    // Sin descarga disponible: vuelve a la guía (o al inicio si no existe).
    return NextResponse.redirect(new URL(r ? `/${r.slug}` : '/', req.url), 302);
  }
  const res = NextResponse.redirect(target, 302);
  res.headers.set('Cache-Control', 'no-store');
  res.headers.set('X-Robots-Tag', 'noindex');
  res.headers.set('Referrer-Policy', 'no-referrer');
  return res;
}
