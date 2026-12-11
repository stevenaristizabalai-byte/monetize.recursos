import { promises as fs } from 'node:fs';
import path from 'node:path';
import { UPLOAD_DIR } from '@/lib/repo/local';

/** Sirve las imágenes subidas en modo local. En Supabase se usan URLs de Storage. */
const TYPES: Record<string, string> = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp', gif: 'image/gif' };

export async function GET(_req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const m = /^[a-f0-9-]{36}\.(jpg|png|webp|gif)$/.exec(file);
  if (!m) return new Response('Not found', { status: 404 });
  try {
    const data = await fs.readFile(path.join(UPLOAD_DIR, file));
    return new Response(new Uint8Array(data), {
      headers: { 'Content-Type': TYPES[m[1]], 'Cache-Control': 'public, max-age=31536000, immutable' },
    });
  } catch {
    return new Response('Not found', { status: 404 });
  }
}
