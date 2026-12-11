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
}

export const ALLOWED_IMAGE_TYPES: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/gif': 'gif',
};
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
