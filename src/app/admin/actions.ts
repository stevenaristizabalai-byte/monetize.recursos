'use server';

import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { requireAdmin, signOut } from '@/lib/auth';
import { DuplicateError, MAX_IMAGE_BYTES, ALLOWED_IMAGE_TYPES, repo, resourceImages } from '@/lib/repo';
import { RESERVED_SLUGS, plainTitle, youtubeInfo, type Resource } from '@/lib/resource';
import { resourceInputSchema } from '@/lib/schema';

export type SaveResult =
  | { ok: true; resource: Resource }
  | { ok: false; field?: 'keyword' | 'slug'; message: string };

const SAVE_BLOCKED = 'No se puede guardar: revisa la palabra clave y el enlace en Información.';

export async function saveResource(id: string | null, payload: unknown): Promise<SaveResult> {
  await requireAdmin();

  const parsed = resourceInputSchema.safeParse(payload);
  if (!parsed.success) {
    const issue = parsed.error.issues[0];
    const field = issue?.path[0];
    if (field === 'keyword' || field === 'slug') return { ok: false, field, message: SAVE_BLOCKED };
    return { ok: false, message: 'Hay datos no válidos en el formulario. Revisa los campos e inténtalo de nuevo.' };
  }
  // Video o imagen, no ambos: con YouTube se muestra el video y la imagen sobra (se borra de Storage).
  const input = youtubeInfo(parsed.data.videoUrl) ? { ...parsed.data, videoThumb: null } : parsed.data;
  if (RESERVED_SLUGS.has(input.slug)) return { ok: false, field: 'slug', message: SAVE_BLOCKED };

  // Comprobación previa con mensaje claro; la restricción UNIQUE de la base de datos es la garantía final.
  let all: Resource[];
  try {
    all = await repo.list();
  } catch (e) {
    console.error('saveResource list', e);
    return { ok: false, message: 'No pudimos guardar el recurso. Inténtalo de nuevo en unos segundos.' };
  }
  const kwOwner = all.find((r) => r.id !== id && r.keyword === input.keyword);
  if (kwOwner)
    return { ok: false, field: 'keyword', message: `Esta palabra clave ya la usa «${plainTitle(kwOwner.title)}». Elige otra.` };
  const slugOwner = all.find((r) => r.id !== id && r.slug === input.slug);
  if (slugOwner) return { ok: false, field: 'slug', message: `Este enlace ya lo usa «${plainTitle(slugOwner.title)}».` };

  const previous = id ? all.find((r) => r.id === id) : undefined;
  if (id && !previous) return { ok: false, message: 'Este recurso ya no existe. Puede que lo hayas eliminado.' };

  try {
    const resource = id ? await repo.update(id, input) : await repo.create(input);
    revalidatePath('/admin');
    revalidatePath(`/${resource.slug}`);
    if (previous && previous.slug !== resource.slug) revalidatePath(`/${previous.slug}`);
    await cleanImages(previous ? resourceImages(previous).filter((u) => !resourceImages(resource).includes(u)) : []);
    return { ok: true, resource };
  } catch (e) {
    if (e instanceof DuplicateError) return { ok: false, field: e.field, message: SAVE_BLOCKED };
    console.error('saveResource', e);
    return { ok: false, message: 'No pudimos guardar el recurso. Inténtalo de nuevo en unos segundos.' };
  }
}

export async function deleteResource(id: string): Promise<{ ok: boolean; message?: string }> {
  await requireAdmin();
  try {
    const removed = await repo.remove(id);
    revalidatePath('/admin');
    if (removed) revalidatePath(`/${removed.slug}`);
    await cleanImages(removed ? resourceImages(removed) : []);
    return { ok: true };
  } catch (e) {
    console.error('deleteResource', e);
    return { ok: false, message: 'No pudimos eliminar el recurso. Inténtalo de nuevo.' };
  }
}

export async function uploadImage(form: FormData): Promise<{ url?: string; error?: string }> {
  await requireAdmin();
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) return { error: 'Selecciona una imagen.' };
  if (!ALLOWED_IMAGE_TYPES[file.type]) return { error: 'Usa una imagen JPG, PNG, WebP o GIF.' };
  if (file.size > MAX_IMAGE_BYTES) return { error: 'La imagen pesa más de 5 MB.' };
  try {
    return { url: await repo.uploadImage(file) };
  } catch (e) {
    console.error('uploadImage', e);
    return { error: 'No pudimos subir la imagen. Inténtalo de nuevo.' };
  }
}

export async function logout() {
  await signOut();
  redirect('/login');
}

/** Limpieza de imágenes sin usar; si falla no afecta a la acción principal. */
async function cleanImages(released: string[]) {
  try {
    await repo.cleanImages(released);
  } catch (e) {
    console.error('cleanImages', e);
  }
}
