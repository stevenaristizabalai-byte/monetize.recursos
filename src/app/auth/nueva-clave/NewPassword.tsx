'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { I } from '@/components/icons';
import { supabaseBrowser } from '@/lib/supabase/browser';

type Phase = 'checking' | 'ready' | 'invalid' | 'saving' | 'done';

/**
 * Recibe el enlace del correo de Supabase (invitación o recuperación) en cualquiera
 * de sus formatos (#access_token, ?code o ?token_hash) y permite definir la contraseña.
 */
export function NewPassword() {
  const [phase, setPhase] = useState<Phase>('checking');
  const [email, setEmail] = useState('');
  const [pw, setPw] = useState('');
  const [pw2, setPw2] = useState('');
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const db = supabaseBrowser();
    const url = new URL(window.location.href);
    const hash = new URLSearchParams(url.hash.slice(1));
    const q = url.searchParams;

    (async () => {
      try {
        if (hash.get('access_token') && hash.get('refresh_token')) {
          const { error } = await db.auth.setSession({ access_token: hash.get('access_token')!, refresh_token: hash.get('refresh_token')! });
          if (error) throw error;
        } else if (q.get('code')) {
          const { error } = await db.auth.exchangeCodeForSession(q.get('code')!);
          if (error) throw error;
        } else if (q.get('token_hash') && q.get('type')) {
          const { error } = await db.auth.verifyOtp({ token_hash: q.get('token_hash')!, type: q.get('type') as 'recovery' | 'invite' });
          if (error) throw error;
        }
      } catch {
        // se resuelve abajo: sin sesión el enlace no es válido
      }
      window.history.replaceState(null, '', url.pathname); // quita los tokens de la barra de direcciones
      const { data } = await db.auth.getUser();
      if (data.user) {
        setEmail(data.user.email ?? '');
        setPhase('ready');
      } else setPhase('invalid');
    })();
  }, []);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (pw.length < 8) return setError('Usa al menos 8 caracteres.');
    if (pw !== pw2) return setError('Las contraseñas no coinciden.');
    setPhase('saving');
    const { error } = await supabaseBrowser().auth.updateUser({ password: pw });
    if (error) {
      setPhase('ready');
      return setError(/different|same/i.test(error.message) ? 'Usa una contraseña distinta a la anterior.' : /weak|short|characters/i.test(error.message) ? 'Esa contraseña es muy débil. Prueba con una más larga.' : 'No pudimos guardar la contraseña. Inténtalo de nuevo.');
    }
    setPhase('done');
    window.location.href = '/admin';
  };

  if (phase === 'checking')
    return (
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, color: '#4F4F57', fontSize: 14.5 }}>
        <span className="spin spin-sm" />
        Verificando tu enlace…
      </div>
    );

  if (phase === 'invalid')
    return (
      <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
        <h1 style={{ fontSize: 24, fontWeight: 800, letterSpacing: '-0.03em' }}>Este enlace ya no funciona</h1>
        <p style={{ fontSize: 14.5, color: '#4F4F57', lineHeight: 1.5 }}>Los enlaces del correo vencen después de un tiempo y solo se pueden usar una vez. Pide uno nuevo desde el inicio de sesión.</p>
        <Link href="/login" className="btn btn-p" style={{ width: '100%' }}>Ir a iniciar sesión</Link>
      </div>
    );

  const busy = phase === 'saving' || phase === 'done';
  return (
    <form onSubmit={submit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }} noValidate>
      <div>
        <h1 style={{ fontSize: 26, fontWeight: 800, letterSpacing: '-0.03em' }}>Crea tu contraseña</h1>
        <p style={{ fontSize: 14.5, color: '#5C5C64', marginTop: 6, lineHeight: 1.5 }}>
          Para <b>{email}</b>. La usarás para entrar a tu panel.
        </p>
      </div>
      <input type="email" name="email" autoComplete="username" value={email} readOnly hidden />
      <div>
        <label className="lbl" htmlFor="pw">Contraseña nueva</label>
        <input id="pw" type="password" className="inp" autoComplete="new-password" value={pw} onChange={(e) => setPw(e.target.value)} required minLength={8} autoFocus />
        <p className="hint">Mínimo 8 caracteres.</p>
      </div>
      <div>
        <label className="lbl" htmlFor="pw2">Repite la contraseña</label>
        <input id="pw2" type="password" className={error ? 'inp err' : 'inp'} autoComplete="new-password" value={pw2} onChange={(e) => setPw2(e.target.value)} required />
      </div>
      {error && (
        <p role="alert" className="hint" style={{ margin: 0, color: '#B42318', display: 'flex', alignItems: 'center', gap: 6 }}>
          <I.warn size={15} />
          {error}
        </p>
      )}
      <button type="submit" className={busy ? 'btn btn-p busy' : 'btn btn-p'} disabled={busy} style={{ width: '100%' }}>
        {busy && <span className="spin spin-sm" style={{ borderColor: 'rgba(255,255,255,.35)', borderTopColor: '#fff' }} />}
        Guardar y entrar
      </button>
    </form>
  );
}
