import type { Metadata } from 'next';
import { Editor } from '@/components/editor/Editor';
import { requireAdmin } from '@/lib/auth';
import { repo } from '@/lib/repo';
import { newResourceDraft, toRef } from '@/lib/resource';
import { siteUrl } from '@/lib/env';

export const metadata: Metadata = { title: 'Crear recurso' };

export default async function NewResourcePage() {
  await requireAdmin();
  const others = (await repo.list()).map(toRef);
  return <Editor key="new" id={null} initial={newResourceDraft()} others={others} baseUrl={siteUrl()} />;
}
