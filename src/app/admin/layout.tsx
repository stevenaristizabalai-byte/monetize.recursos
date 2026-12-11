import type { Metadata } from 'next';
import { cookies } from 'next/headers';
import { AdminShell, SIDE_COOKIE } from '@/components/admin/AdminShell';
import { requireAdmin } from '@/lib/auth';

export const metadata: Metadata = { title: 'Panel', robots: { index: false, follow: false } };

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const admin = await requireAdmin();
  const closed = (await cookies()).get(SIDE_COOKIE)?.value === 'closed';
  return (
    <AdminShell admin={admin} initialClosed={closed}>
      {children}
    </AdminShell>
  );
}
