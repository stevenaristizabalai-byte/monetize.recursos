import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="mz" style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, padding: 24, textAlign: 'center' }}>
      <img src="/brand/mascota.png" alt="" style={{ width: 240, height: 'auto', borderRadius: 20 }} />
      <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.02em', marginTop: 8 }}>Este recurso no existe</h1>
      <p style={{ fontSize: 15, color: '#4F4F57', maxWidth: 360, lineHeight: 1.5 }}>
        Puede que el enlace haya cambiado o que el recurso ya no esté disponible.
      </p>
      <Link href="https://monetize.com" className="btn btn-p btn-sm" style={{ height: 44, marginTop: 8 }}>
        Ir a Monetize
      </Link>
    </main>
  );
}
