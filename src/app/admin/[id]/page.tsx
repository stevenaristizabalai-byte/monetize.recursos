import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Editor } from '@/components/editor/Editor';
import { requireAdmin } from '@/lib/auth';
import { repo } from '@/lib/repo';
import { plainTitle, toRef, type ResourceInput } from '@/lib/resource';
import { siteUrl } from '@/lib/env';

type Props = { params: Promise<{ id: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const r = await repo.get((await params).id).catch(() => null);
  return { title: r ? `Editar · ${plainTitle(r.title)}` : 'Editar recurso' };
}

export default async function EditResourcePage({ params }: Props) {
  await requireAdmin();
  const { id } = await params;
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const all = await repo.list();
  const r = all.find((x) => x.id === id);
  if (!r) notFound();
  const { id: _id, createdAt: _c, updatedAt: _u, ...input } = r;
  return <Editor key={r.id} id={r.id} initial={input as ResourceInput} others={all.map(toRef)} baseUrl={siteUrl()} />;
}
