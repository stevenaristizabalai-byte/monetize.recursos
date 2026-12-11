'use client';

import { useActionState, useState } from 'react';
import { I } from '@/components/icons';
import { loginAction, resetAction, type LoginState, type ResetState } from './actions';

const spinner = <span className="spin spin-sm" style={{ borderColor: 'rgba(255,255,255,.35)', borderTopColor: '#fff' }} />;

function ErrorLine({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="hint" style={{ margin: 0, color: '#B42318', display: 'flex', alignItems: 'center', gap: 6 }}>
      <I.warn size={15} />
      {children}
    </p>
  );
}

const linkBtn: React.CSSProperties = { border: 0, background: 'transparent', padding: 0, font: 'inherit', fontSize: 13.5, fontWeight: 700, color: '#0B0B0C', textDecoration: 'underline', cursor: 'pointer', alignSelf: 'center' };

export function LoginForm({ defaultEmail, canReset }: { defaultEmail?: string; canReset?: boolean }) {
  const [mode, setMode] = useState<'login' | 'reset'>('login');
  // Campo controlado: React reinicia los formularios tras cada acción y así el correo no se borra.
  const [email, setEmail] = useState(defaultEmail ?? '');
  const [state, action, pending] = useActionState<LoginState, FormData>(loginAction, {});
  const [reset, resetAct, resetting] = useActionState<ResetState, FormData>(resetAction, {});

  const emailField = (
    <div>
      <label className="lbl" htmlFor="email">Correo</label>
      <input id="email" name="email" type="email" className="inp" autoComplete="username" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="tucorreo@dominio.com" />
    </div>
  );

  if (mode === 'reset') {
    return reset.sent ? (
      <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <p style={{ display: 'flex', gap: 10, padding: '12px 14px', borderRadius: 12, background: '#ECFDF3', border: '1px solid #ABEFC6', color: '#067647', fontSize: 14, lineHeight: 1.5 }}>
          <span style={{ paddingTop: 2 }}><I.check size={16} /></span>
          <span>Si <b>{email}</b> es el correo del administrador, te llegará un enlace para crear tu contraseña. Revisa también la carpeta de spam.</span>
        </p>
        <button type="button" style={linkBtn} onClick={() => setMode('login')}>Volver a iniciar sesión</button>
      </div>
    ) : (
      <form action={resetAct} className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 16 }} noValidate>
        <p style={{ fontSize: 14, color: '#4F4F57', lineHeight: 1.5 }}>Te enviaremos un enlace para crear una contraseña nueva.</p>
        {emailField}
        {reset.error && <ErrorLine>{reset.error}</ErrorLine>}
        <button type="submit" className={resetting ? 'btn btn-p busy' : 'btn btn-p'} disabled={resetting} style={{ width: '100%' }}>
          {resetting && spinner}
          Enviar enlace
        </button>
        <button type="button" style={linkBtn} onClick={() => setMode('login')}>Volver a iniciar sesión</button>
      </form>
    );
  }

  return (
    <form action={action} style={{ display: 'flex', flexDirection: 'column', gap: 16 }} noValidate>
      {emailField}
      <div>
        <label className="lbl" htmlFor="password">Contraseña</label>
        <input id="password" name="password" type="password" className={state.error ? 'inp err' : 'inp'} autoComplete="current-password" required />
      </div>
      {state.error && <ErrorLine>{state.error}</ErrorLine>}
      <button type="submit" className={pending ? 'btn btn-p busy' : 'btn btn-p'} disabled={pending} style={{ width: '100%', marginTop: 4 }}>
        {pending && spinner}
        Entrar
      </button>
      {canReset && (
        <button type="button" style={linkBtn} onClick={() => setMode('reset')}>
          ¿Olvidaste tu contraseña o es tu primera vez?
        </button>
      )}
    </form>
  );
}
