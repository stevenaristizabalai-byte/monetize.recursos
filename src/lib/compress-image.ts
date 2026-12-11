/**
 * Reduce una imagen en el navegador antes de subirla: la escala a un máximo de
 * MAX_SIDE px por lado y la guarda en WebP (o JPEG si el navegador no sabe crear WebP).
 * Una foto de 2–5 MB suele quedar en 100–300 KB, sin pérdida visible en la guía.
 * Los GIF no se tocan (perderían la animación). Si el resultado no es más liviano, se usa el original.
 */
const MAX_SIDE = 1600;
const QUALITY = 0.82;

export async function compressImage(file: File): Promise<File> {
  if (file.type === 'image/gif' || typeof createImageBitmap !== 'function') return file;

  let bitmap: ImageBitmap;
  try {
    bitmap = await createImageBitmap(file);
  } catch {
    return file;
  }

  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const w = Math.max(1, Math.round(bitmap.width * scale));
  const h = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return file;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(bitmap, 0, 0, w, h);
  bitmap.close();

  const toBlob = (type: string) => new Promise<Blob | null>((ok) => canvas.toBlob(ok, type, QUALITY));
  let blob = await toBlob('image/webp');
  // Safari antiguo no crea WebP: devuelve PNG. En ese caso, JPEG (o PNG si la imagen tiene transparencia).
  if (!blob || blob.type !== 'image/webp') {
    const keepAlpha = file.type === 'image/png' || file.type === 'image/webp';
    blob = await toBlob(keepAlpha ? 'image/png' : 'image/jpeg');
  }
  if (!blob || blob.size >= file.size) return file;

  const ext = blob.type === 'image/webp' ? 'webp' : blob.type === 'image/png' ? 'png' : 'jpg';
  const base = file.name.replace(/\.[^.]+$/, '') || 'imagen';
  return new File([blob], `${base}.${ext}`, { type: blob.type });
}
