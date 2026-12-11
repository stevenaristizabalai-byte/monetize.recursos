import type { Metadata } from 'next';
import { isSupabase } from '@/lib/env';
import { localCredentials } from '@/lib/auth';
import { LoginForm } from './LoginForm';

export const metadata: Metadata = { title: 'Iniciar sesión', robots: { index: false } };

export default function LoginPage() {
  const dev = !isSupabase && localCredentials().usingDevDefaults ? localCredentials() : null;
  return (
    <main className="mz" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#FCFCFC' }}>
      <div className="card fade" style={{ width: 420, maxWidth: '100%', padding: 32, borderRadius: 24, display: 'flex', flexDirection: 'column', gap: 22, boxShadow: '0 20px 50px rgba(11,11,12,.06)' }}>
        <img src="/brand/logo.png" alt="Monetize" style={{ height: 24, width: 'auto', alignSelf: 'flex-start' }} />
        <div>
          <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em' }}>Inicia sesión</h1>
          <p style={{ fontSize: 14.5, color: '#5C5C64', marginTop: 6, lineHeight: 1.5 }}>Entra a tu panel para crear y editar tus recursos.</p>
        </div>
        <LoginForm defaultEmail={dev?.email} canReset={isSupabase} />
        {dev && (
          <p className="hint" style={{ margin: 0, padding: '10px 12px', background: '#F7F7F8', borderRadius: 10 }}>
            Modo local de desarrollo: entra con <b className="mono">{dev.email}</b> y la contraseña <b className="mono">{dev.password}</b>. Configura <span className="mono">ADMIN_EMAIL</span> y <span className="mono">ADMIN_PASSWORD</span> para cambiarlos.
          </p>
        )}
        <p style={{ fontSize: 12.5, color: '#8B8B93', textAlign: 'center' }}>Aprende. Construye. Automatiza. Monetiza.</p>
      </div>
    </main>
  );
}
