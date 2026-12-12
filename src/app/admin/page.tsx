import type { Metadata } from 'next';
import { ResourcesView } from '@/components/admin/ResourcesView';
import { requireAdmin } from '@/lib/auth';
import { repo } from '@/lib/repo';
import { siteUrl } from '@/lib/env';
import { videoThumbUrl } from '@/lib/resource';

export const metadata: Metadata = { title: 'Mis recursos' };

export default async function ResourcesPage() {
  await requireAdmin();
  const list = await repo.list();
  const rows = list.map((r) => ({
    id: r.id,
    title: r.title,
    slug: r.slug,
    keyword: r.keyword,
    updatedAt: r.updatedAt,
    thumb: r.videoThumb || videoThumbUrl(r.videoUrl),
    mods: {
      video: r.toggles.video,
      modules: r.toggles.modules && r.modules.length > 0,
      checklist: r.toggles.checklist && r.checklist.length > 0,
      whatsapp: r.toggles.whatsapp && r.toggles.waBtn,
    },
  }));
  return <ResourcesView rows={rows} baseUrl={siteUrl()} />;
}
