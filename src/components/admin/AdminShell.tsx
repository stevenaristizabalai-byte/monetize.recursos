'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useRef, useState, useTransition, type ReactNode } from 'react';
import { I } from '../icons';
import { ConfirmDialog } from './ConfirmDialog';
import { logout } from '@/app/admin/actions';
import type { Admin } from '@/lib/auth';

/* ——— Aviso de cambios sin guardar ——— */

type Guard = { setDirty: (d: boolean) => void; navigate: (href: string) => void };
const GuardCtx = createContext<Guard>({ setDirty: () => {}, navigate: () => {} });
export const useNavGuard = () => useContext(GuardCtx);

export const SIDE_COOKIE = 'mr_side';

export function AdminShell({ admin, initialClosed, children }: { admin: Admin; initialClosed: boolean; children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [closed, setClosed] = useState(initialClosed);
  const [prof, setProf] = useState(false);
  const [logoutAsk, setLogoutAsk] = useState(false);
  const [leaving, startLeaving] = useTransition();
  const dirty = useRef(false);
  const [pendingHref, setPendingHref] = useState<string | null>(null);

  const view = pathname.startsWith('/admin/nuevo') ? 'new' : 'res';

  const toggleSide = () => {
    const next = !closed;
    setClosed(next);
    document.cookie = `${SIDE_COOKIE}=${next ? 'closed' : 'open'}; path=/; max-age=31536000; samesite=lax`;
  };

  const setDirty = useCallback((d: boolean) => {
    dirty.current = d;
  }, []);

  const navigate = useCallback(
    (href: string) => {
      if (dirty.current) setPendingHref(href);
      else router.push(href);
    },
    [router],
  );

  // Aviso del navegador al cerrar la pestaña con cambios sin guardar.
  useEffect(() => {
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, []);

  useEffect(() => {
    if (!prof) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setProf(false);
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [prof]);

  const navLink = (href: string, key: 'new' | 'res', label: string, icon: ReactNode) => (
    <Link
      href={href}
      onClick={(e) => {
        if (e.metaKey || e.ctrlKey || e.shiftKey) return;
        e.preventDefault();
        navigate(href);
      }}
      className={view === key ? 'nv on' : 'nv'}
      aria-current={view === key ? 'page' : undefined}
    >
      {icon}
      <span style={{ flex: 1 }}>{label}</span>
    </Link>
  );

  return (
    <GuardCtx.Provider value={{ setDirty, navigate }}>
      <div className="mz mz-admin" style={{ width: '100%', minHeight: '100vh', display: 'flex', background: '#FFFFFF', position: 'relative' }}>
        {!closed ? (
          <aside
            style={{
              flex: '0 0 256px',
              background: '#FFFFFF',
              borderRight: '1px solid #EEEEF1',
              padding: '26px 16px 20px',
              display: 'flex',
              flexDirection: 'column',
              gap: 28,
              position: 'sticky',
              top: 0,
              zIndex: prof ? 45 : 'auto',
              alignSelf: 'flex-start',
              height: '100vh',
              overflowY: 'auto',
            }}
          >
            <div style={{ padding: '0 0 0 10px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <img src="/brand/logo.png" alt="Monetize" style={{ height: 24, width: 'auto', display: 'block' }} />
              <button type="button" className="ib bare" onClick={toggleSide} aria-label="Ocultar barra lateral" aria-expanded="true" title="Ocultar barra lateral">
                <I.sidebar size={19} />
              </button>
            </div>
            <nav aria-label="Administrador" style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {navLink('/admin/nuevo', 'new', 'Crear recurso', <I.plus size={20} />)}
              {navLink('/admin', 'res', 'Mis recursos', <I.folder size={20} />)}
            </nav>
            <div style={{ flex: 1 }} />
            <div style={{ borderTop: '1px solid #F0F0F2', paddingTop: 12, position: 'relative' }}>
              {prof && (
                <div
                  role="menu"
                  aria-label="Opciones de perfil"
                  className="fade"
                  style={{
                    position: 'absolute',
                    left: 0,
                    right: 0,
                    bottom: 'calc(100% + 8px)',
                    background: '#FFFFFF',
                    border: '1px solid #E7E7EA',
                    borderRadius: 14,
                    padding: 6,
                    boxShadow: '0 14px 34px rgba(11,11,12,.12)',
                    zIndex: 10,
                  }}
                >
                  <button
                    type="button"
                    role="menuitem"
                    className="nv"
                    autoFocus
                    onClick={() => {
                      setProf(false);
                      setLogoutAsk(true);
                    }}
                    style={{ border: 0, width: '100%', cursor: 'pointer', color: '#B42318', height: 42 }}
                  >
                    <I.logout size={18} />
                    <span>Cerrar sesión</span>
                  </button>
                </div>
              )}
              <button
                type="button"
                onClick={() => setProf(!prof)}
                aria-haspopup="menu"
                aria-expanded={prof}
                className="profbtn"
                style={{
                  width: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  gap: 12,
                  padding: '8px 6px',
                  border: 0,
                  borderRadius: 12,
                  background: prof ? '#F3F3F5' : 'transparent',
                  cursor: 'pointer',
                  textAlign: 'left',
                  font: 'inherit',
                  color: '#0B0B0C',
                }}
              >
                <Avatar name={admin.name} />
                <span style={{ flex: 1, minWidth: 0 }}>
                  <span style={{ display: 'block', fontSize: 14, fontWeight: 700 }}>{admin.name}</span>
                  <span style={{ display: 'block', fontSize: 12.5, color: '#5C5C64', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                    {admin.email}
                  </span>
                </span>
                <span style={{ color: '#5C5C64' }}>
                  <I.chevUp size={17} sw={2} />
                </span>
              </button>
            </div>
          </aside>
        ) : (
          <aside
            className="fade"
            style={{
              flex: '0 0 76px',
              background: '#FFFFFF',
              borderRight: '1px solid #EEEEF1',
              padding: '22px 16px 20px',
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              gap: 20,
              position: 'sticky',
              top: 0,
              alignSelf: 'flex-start',
              height: '100vh',
            }}
          >
            <button type="button" className="ib bare" onClick={toggleSide} aria-label="Mostrar barra lateral" aria-expanded="false" title="Monetize" style={{ width: 44, height: 44 }}>
              <img src="/brand/logo-simbolo.png" alt="Monetize" style={{ height: 18, width: 'auto', display: 'block' }} />
            </button>
            <nav aria-label="Administrador" style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              <button type="button" onClick={toggleSide} className={view === 'new' ? 'nv on' : 'nv'} aria-label="Crear recurso" title="Crear recurso" style={{ width: 44, padding: 0, justifyContent: 'center', border: 0, cursor: 'pointer' }}>
                <I.plus size={20} />
              </button>
              <button type="button" onClick={toggleSide} className={view === 'res' ? 'nv on' : 'nv'} aria-label="Mis recursos" title="Mis recursos" style={{ width: 44, padding: 0, justifyContent: 'center', border: 0, cursor: 'pointer' }}>
                <I.folder size={20} />
              </button>
            </nav>
            <div style={{ flex: 1 }} />
            <button
              type="button"
              onClick={toggleSide}
              aria-label="Mostrar barra lateral"
              title={`${admin.name} · ${admin.email}`}
              style={{ width: 38, height: 38, borderRadius: '50%', background: '#0B0B0C', color: '#FFFFFF', border: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', font: 'inherit', fontSize: 14, fontWeight: 800, cursor: 'pointer' }}
            >
              {initial(admin.name)}
            </button>
          </aside>
        )}

        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column' }}>{children}</div>

        {prof && <div onClick={() => setProf(false)} aria-hidden="true" style={{ position: 'fixed', inset: 0, zIndex: 40, background: 'transparent' }} />}

        {logoutAsk && (
          <ConfirmDialog
            icon={<I.logout size={22} />}
            title="¿Estás seguro de cerrar sesión?"
            text="Tendrás que volver a iniciar sesión para crear o editar tus recursos."
            confirmLabel="Cerrar sesión"
            busy={leaving}
            onCancel={() => setLogoutAsk(false)}
            onConfirm={() =>
              startLeaving(async () => {
                dirty.current = false;
                await logout();
              })
            }
          />
        )}

        {pendingHref && (
          <ConfirmDialog
            icon={<I.warn size={22} />}
            title="Tienes cambios sin guardar"
            text="Si sales ahora, perderás los cambios que hiciste en este recurso."
            confirmLabel="Salir sin guardar"
            cancelLabel="Seguir editando"
            onCancel={() => setPendingHref(null)}
            onConfirm={() => {
              dirty.current = false;
              const href = pendingHref;
              setPendingHref(null);
              router.push(href);
            }}
          />
        )}
      </div>
    </GuardCtx.Provider>
  );
}

const initial = (name: string) => (name.trim()[0] ?? 'S').toUpperCase();

function Avatar({ name }: { name: string }) {
  return (
    <span style={{ width: 38, height: 38, borderRadius: '50%', background: '#0B0B0C', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, fontWeight: 800, flex: 'none' }}>
      {initial(name)}
    </span>
  );
}
