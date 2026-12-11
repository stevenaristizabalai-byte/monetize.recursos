'use client';

import { useEffect } from 'react';

/** Error inesperado en el panel: mensaje en español, sin perder el borrador (queda en este navegador). */
export default function AdminError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <main className="mz" style={{ flex: 1, minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 32, background: '#FCFCFC' }}>
      <div style={{ maxWidth: 460, display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em' }}>Algo salió mal</h1>
        <p style={{ fontSize: 15, lineHeight: 1.55, color: '#4F4F57' }}>
          No te preocupes: lo que estabas escribiendo quedó guardado en este navegador y se recuperará al volver a abrir el recurso.
        </p>
        <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
          <button type="button" className="btn btn-p" style={{ height: 46 }} onClick={() => reset()}>
            Reintentar
          </button>
          <button type="button" className="btn btn-s" style={{ height: 46 }} onClick={() => window.location.reload()}>
            Recargar la página
          </button>
        </div>
        <p className="mono" style={{ fontSize: 11.5, color: '#8B8B93', wordBreak: 'break-word' }}>
          Detalle técnico: {error.message || 'sin mensaje'}
          {error.digest ? ` · ${error.digest}` : ''}
        </p>
      </div>
    </main>
  );
}
