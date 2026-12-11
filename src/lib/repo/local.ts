import 'server-only';
import { promises as fs } from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { withDefaults, type Resource, type ResourceInput } from '../resource';
import { SAMPLE_RESOURCE } from '../sample';
import { ALLOWED_IMAGE_TYPES, DuplicateError, ORPHAN_GRACE_MS, type ResourceRepo } from './types';

/**
 * Modo local: guarda los recursos en `.data/resources.json` y las imágenes en
 * `.data/uploads`. Pensado para desarrollar sin Supabase. No sirve en Vercel
 * (su sistema de archivos es de solo lectura).
 */
const DATA_DIR = process.env.LOCAL_DATA_DIR || path.join(process.cwd(), '.data');
const DB_FILE = path.join(DATA_DIR, 'resources.json');
export const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');

let queue: Promise<unknown> = Promise.resolve();
/** Serializa las escrituras para no perder cambios concurrentes. */
function exclusive<T>(fn: () => Promise<T>): Promise<T> {
  const run = queue.then(fn, fn);
  queue = run.catch(() => undefined);
  return run;
}

async function readAll(): Promise<Resource[]> {
  try {
    const raw = await fs.readFile(DB_FILE, 'utf8');
    return (JSON.parse(raw) as Resource[]).map((r) => withDefaults(r));
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code !== 'ENOENT') throw e;
    const now = new Date().toISOString();
    const seed: Resource[] = [{ ...SAMPLE_RESOURCE, id: randomUUID(), createdAt: now, updatedAt: now }];
    await writeAll(seed);
    return seed;
  }
}

async function writeAll(list: Resource[]) {
  await fs.mkdir(DATA_DIR, { recursive: true });
  const tmp = `${DB_FILE}.${process.pid}.tmp`;
  await fs.writeFile(tmp, JSON.stringify(list, null, 2));
  await fs.rename(tmp, DB_FILE);
}

function assertUnique(list: Resource[], input: ResourceInput, selfId?: string) {
  if (list.some((r) => r.id !== selfId && r.keyword === input.keyword)) throw new DuplicateError('keyword');
  if (list.some((r) => r.id !== selfId && r.slug === input.slug)) throw new DuplicateError('slug');
}

export const localRepo: ResourceRepo = {
  async list() {
    const list = await readAll();
    return list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
  },
  async get(id) {
    return (await readAll()).find((r) => r.id === id) ?? null;
  },
  async getBySlug(slug) {
    return (await readAll()).find((r) => r.slug === slug) ?? null;
  },
  create(input) {
    return exclusive(async () => {
      const list = await readAll();
      assertUnique(list, input);
      const now = new Date().toISOString();
      const res: Resource = { ...input, id: randomUUID(), createdAt: now, updatedAt: now };
      await writeAll([...list, res]);
      return res;
    });
  },
  update(id, input) {
    return exclusive(async () => {
      const list = await readAll();
      const i = list.findIndex((r) => r.id === id);
      if (i < 0) throw new Error('not_found');
      assertUnique(list, input, id);
      const res: Resource = { ...list[i], ...input, id, updatedAt: new Date().toISOString() };
      list[i] = res;
      await writeAll(list);
      return res;
    });
  },
  remove(id) {
    return exclusive(async () => {
      const list = await readAll();
      const found = list.find((r) => r.id === id) ?? null;
      if (found) await writeAll(list.filter((r) => r.id !== id));
      return found;
    });
  },
  async uploadImage(file) {
    const ext = ALLOWED_IMAGE_TYPES[file.type];
    await fs.mkdir(UPLOAD_DIR, { recursive: true });
    const name = `${randomUUID()}.${ext}`;
    await fs.writeFile(path.join(UPLOAD_DIR, name), Buffer.from(await file.arrayBuffer()));
    return `/media/${name}`;
  },
  async cleanImages(released = []) {
    const used = JSON.stringify(await readAll());
    let names: string[];
    try {
      names = await fs.readdir(UPLOAD_DIR);
    } catch {
      return 0;
    }
    let n = 0;
    for (const name of names) {
      if (used.includes(`/media/${name}`)) continue;
      const file = path.join(UPLOAD_DIR, name);
      const old = Date.now() - (await fs.stat(file)).mtimeMs > ORPHAN_GRACE_MS;
      if (old || released.some((u) => u.endsWith(`/media/${name}`))) {
        await fs.unlink(file);
        n++;
      }
    }
    return n;
  },
};
