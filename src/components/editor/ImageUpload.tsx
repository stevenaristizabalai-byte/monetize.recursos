'use client';

import { useRef, useState, useTransition } from 'react';
import { I } from '../icons';
import { uploadImage } from '@/app/admin/actions';

/** Botón "Subir imagen" que sube el archivo y devuelve su URL. */
export function ImageUpload({ label, onUploaded, onError }: { label: string; onUploaded: (url: string) => void; onError: (msg: string) => void }) {
  const [busy, start] = useTransition();
  const [name] = useState(() => `up-${Math.random().toString(36).slice(2, 8)}`);
  const input = useRef<HTMLInputElement>(null);

  const onChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/')) return onError('Selecciona un archivo de imagen.');
    if (file.size > 5 * 1024 * 1024) return onError('La imagen pesa más de 5 MB.');
    const fd = new FormData();
    fd.append('file', file);
    start(async () => {
      const res = await uploadImage(fd);
      if (res.url) onUploaded(res.url);
      else onError(res.error ?? 'No pudimos subir la imagen.');
    });
  };

  return (
    <label htmlFor={name} className={`btn btn-s btn-sm${busy ? ' busy' : ''}`} style={{ height: 42 }} aria-busy={busy}>
      {busy ? <span className="spin spin-sm" /> : <I.upload size={17} />}
      {busy ? 'Subiendo…' : label}
      <input ref={input} id={name} type="file" accept="image/jpeg,image/png,image/webp,image/gif" className="file" onChange={onChange} disabled={busy} />
    </label>
  );
}
