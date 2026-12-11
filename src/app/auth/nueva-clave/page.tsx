import type { Metadata } from 'next';
import { NewPassword } from './NewPassword';

export const metadata: Metadata = { title: 'Crea tu contraseña', robots: { index: false } };

export default function NewPasswordPage() {
  return (
    <main className="mz" style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 24, background: '#FCFCFC' }}>
      <div className="card fade" style={{ width: 420, maxWidth: '100%', padding: 32, borderRadius: 24, display: 'flex', flexDirection: 'column', gap: 22, boxShadow: '0 20px 50px rgba(11,11,12,.06)' }}>
        <img src="/brand/logo.png" alt="Monetize" style={{ height: 24, width: 'auto', alignSelf: 'flex-start' }} />
        <NewPassword />
      </div>
    </main>
  );
}
