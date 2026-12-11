'use client';

import { useEffect, useId, useRef, type ReactNode } from 'react';

type Props = {
  icon: ReactNode;
  title: ReactNode;
  text: ReactNode;
  confirmLabel: string;
  cancelLabel?: string;
  busy?: boolean;
  tone?: 'danger' | 'neutral';
  onCancel: () => void;
  onConfirm: () => void;
};

/** Modal de confirmación del diseño (Eliminar recurso / Cerrar sesión). */
export function ConfirmDialog({ icon, title, text, confirmLabel, cancelLabel = 'Cancelar', busy, tone = 'danger', onCancel, onConfirm }: Props) {
  const id = useId();
  const cancelRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const prev = document.activeElement as HTMLElement | null;
    cancelRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onCancel();
    };
    document.addEventListener('keydown', onKey);
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = overflow;
      prev?.focus?.();
    };
  }, [onCancel]);

  return (
    <div className="overlay" onClick={onCancel}>
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby={`${id}-t`}
        aria-describedby={`${id}-d`}
        className="dialog fade"
        onClick={(e) => e.stopPropagation()}
      >
        <span
          style={{
            width: 46,
            height: 46,
            borderRadius: 13,
            background: tone === 'danger' ? '#FEF3F2' : '#F3F3F5',
            color: tone === 'danger' ? '#B42318' : '#0B0B0C',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {icon}
        </span>
        <h2 id={`${id}-t`} style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em' }}>
          {title}
        </h2>
        <p id={`${id}-d`} style={{ fontSize: 14.5, color: '#4F4F57', lineHeight: 1.55 }}>
          {text}
        </p>
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 10, marginTop: 6 }}>
          <button ref={cancelRef} type="button" className="btn btn-s btn-sm" style={{ height: 44 }} onClick={onCancel}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={`btn ${tone === 'danger' ? 'btn-dd' : 'btn-p'} btn-sm${busy ? ' busy' : ''}`}
            style={{ height: 44 }}
            onClick={onConfirm}
            aria-busy={busy}
          >
            {busy && <span className="spin spin-sm" style={{ borderColor: 'rgba(255,255,255,.35)', borderTopColor: '#fff' }} />}
            {confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
