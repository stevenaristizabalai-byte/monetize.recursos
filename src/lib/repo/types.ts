import type { Resource, ResourceInput } from '../resource';

export type UniqueField = 'keyword' | 'slug';

/** Error de unicidad (palabra clave o slug repetidos). */
export class DuplicateError extends Error {
  constructor(public field: UniqueField) {
    super(`duplicate ${field}`);
    this.name = 'DuplicateError';
  }
}

export interface ResourceRepo {
  list(): Promise<Resource[]>;
  get(id: string): Promise<Resource | null>;
  getBySlug(slug: string): Promise<Resource | null>;
  create(input: ResourceInput): Promise<Resource>;
  update(id: string, input: ResourceInput): Promise<Resource>;
  remove(id: string): Promise<Resource | null>;
  /** Guarda una imagen y devuelve su URL pública. */
  uploadImage(file: File): Promise<string>;
  /**
   * Borra del almacenamiento las imágenes que ya no usa ningún recurso:
   * las de `released` (de un recurso eliminado o reemplazadas al guardar) al instante,
   * y cualquier otra huérfana con más de un día (p. ej. subida sin guardar el recurso).
   * Devuelve cuántas borró.
   */
  cleanImages(released?: string[]): Promise<number>;
}

/** Una imagen sin usar se conserva este tiempo por si el recurso aún se está editando. */
export const ORPHAN_GRACE_MS = 24 * 60 * 60 * 1000;

/** URLs de imágenes subidas que usa un recurso. */
export function resourceImages(r: {
  videoThumb: string | null;
  ctaImage: string | null;
  modules?: { videoThumb?: string | null }[];
}): string[] {
  return [r.videoThumb, r.ctaImage, ...(r.modules ?? []).map((m) => m.videoThumb)].filter((u): u is string => !!u);
}

export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
