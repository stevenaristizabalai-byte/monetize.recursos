import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { cache } from 'react';
import { PublicGuide } from '@/components/guide/PublicGuide';
import { repo } from '@/lib/repo';
import { RESERVED_SLUGS, cleanSlug, plainTitle, videoThumbUrl } from '@/lib/resource';
import { siteUrl } from '@/lib/env';

// ISR: la página se cachea y se regenera al guardar (revalidatePath) o cada 5 minutos.
export const revalidate = 300;
export const dynamicParams = true;
export function generateStaticParams() {
  return [];
}

type Props = { params: Promise<{ slug: string }> };

const load = cache(async (raw: string) => {
  const slug = cleanSlug(decodeURIComponent(raw));
  if (!slug || RESERVED_SLUGS.has(slug)) return null;
  return repo.getBySlug(slug);
});

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await load((await params).slug);
  if (!r) return { title: 'Recurso no encontrado' };
  const title = plainTitle(r.title);
  const description = r.description || undefined;
  const image = r.videoThumb || videoThumbUrl(r.videoUrl) || `${siteUrl()}/brand/imagen-cierre.png`;
  return {
    title,
    description,
    // Los recursos se entregan por DM: no queremos que aparezcan en buscadores.
    robots: { index: false, follow: false },
    openGraph: { title, description, images: [image], type: 'article' },
    twitter: { card: 'summary_large_image', title, description, images: [image] },
  };
}

export default async function ResourcePage({ params }: Props) {
  const r = await load((await params).slug);
  if (!r) notFound();
  return <PublicGuide r={r} slug={r.slug} />;
}
