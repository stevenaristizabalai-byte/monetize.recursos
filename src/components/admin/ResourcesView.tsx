'use client';

import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState, useTransition } from 'react';
import { I } from '../icons';
import { ConfirmDialog } from './ConfirmDialog';
import { deleteResource } from '@/app/admin/actions';
import { copyText } from '@/lib/clipboard';
import { plainTitle } from '@/lib/resource';
import { DefaultThumb } from '../guide/Thumb';

export type Row = {
  id: string;
  title: string;
  slug: string;
  keyword: string;
  updatedAt: string;
  thumb: string | null;
  mods: { video: boolean; modules: boolean; checklist: boolean; whatsapp: boolean };
};

const GRID = 'minmax(200px, 1fr) 140px 150px 100px 330px';

const fold = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

/** "Hoy", "Ayer" o "8 dic 2026". */
export function relativeDay(iso: string, now = new Date()): string {
  const d = new Date(iso);
  const startOf = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((startOf(now) - startOf(d)) / 86_400_000);
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Ayer';
  return new Intl.DateTimeFormat('es', { day: 'numeric', month: 'short', year: 'numeric' })
    .format(d)
    .replace(/\./g, '')
    .replace(/ de /g, ' ');
}

export function ResourcesView({ rows: initialRows, baseUrl }: { rows: Row[]; baseUrl: string }) {
  const router = useRouter();
  const [rows, setRows] = useState(initialRows);
  const [q, setQ] = useState('');
  const [pending, setPending] = useState<Row | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [deleting, startDelete] = useTransition();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  useEffect(() => setRows(initialRows), [initialRows]);

  const list = useMemo(() => {
    const term = fold(q.trim());
    if (!term) return rows;
    return rows.filter((r) => fold(`${r.title} ${r.slug} ${r.keyword}`).includes(term));
  }, [rows, q]);

  const confirmDelete = () => {
    if (!pending) return;
    const target = pending;
    startDelete(async () => {
      let res: Awaited<ReturnType<typeof deleteResource>>;
      try {
        res = await deleteResource(target.id);
      } catch (e) {
        console.error('deleteResource', e);
        res = { ok: false, message: 'No pudimos conectar con el servidor. Inténtalo de nuevo.' };
      }
      if (res.ok) {
        setRows((rs) => rs.filter((r) => r.id !== target.id));
        setPending(null);
        router.refresh();
      } else {
        setPending(null);
        setError(res.message ?? 'No pudimos eliminar el recurso.');
        setTimeout(() => setError(null), 4000);
      }
    });
  };

  const total = rows.length;

  return (
    <main style={{ flex: 1, minWidth: 0, padding: '44px 48px 56px', display: 'flex', flexDirection: 'column', gap: 28, background: '#FCFCFC', minHeight: '100vh' }}>
      <header style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 24, flexWrap: 'wrap' }}>
        <div>
          <h1 style={{ fontSize: 34, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.1 }}>Mis recursos</h1>
          <p style={{ fontSize: 16, color: '#5C5C64', marginTop: 8 }}>Crea guías interactivas y comparte su enlace en ManyChat, WhatsApp o Instagram.</p>
        </div>
        <Link href="/admin/nuevo" className="btn btn-p" style={{ height: 48, padding: '0 20px', fontSize: 15.5, borderRadius: 13 }}>
          <I.plus size={19} sw={2.2} />
          Crear recurso
        </Link>
      </header>

      <section className="card" aria-labelledby="res-t" style={{ borderRadius: 22, overflow: 'hidden' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, padding: '18px 24px', flexWrap: 'wrap' }}>
          <h2 id="res-t" style={{ fontSize: 16, fontWeight: 800 }}>
            {total} {total === 1 ? 'recurso' : 'recursos'}
          </h2>
          <div style={{ position: 'relative', width: 300, maxWidth: '100%' }}>
            <label className="sr" htmlFor="q">Buscar recursos</label>
            <span style={{ position: 'absolute', left: 13, top: 12, color: '#6B6B73' }}>
              <I.search size={20} />
            </span>
            <input
              id="q"
              type="search"
              className="inp"
              placeholder="Buscar por nombre o palabra clave"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              style={{ height: 44, paddingLeft: 42 }}
            />
          </div>
        </div>

        {list.length > 0 ? (
          <div style={{ overflowX: 'auto' }}>
            <div style={{ minWidth: 1040 }}>
              <div
                style={{
                  display: 'grid',
                  gridTemplateColumns: GRID,
                  gap: 16,
                  padding: '10px 24px',
                  background: '#FAFAFB',
                  borderTop: '1px solid #ECECEF',
                  borderBottom: '1px solid #ECECEF',
                  fontSize: 12.5,
                  fontWeight: 700,
                  color: '#5C5C64',
                  letterSpacing: '.03em',
                }}
              >
                <span>RECURSO</span>
                <span>PALABRA CLAVE</span>
                <span>CONTENIDO</span>
                <span>ACTUALIZADO</span>
                <span style={{ textAlign: 'right' }}>ACCIONES</span>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {list.map((r, i) => (
                  <ResourceRow
                    key={r.id}
                    r={r}
                    first={i === 0}
                    baseUrl={baseUrl}
                    updated={mounted ? relativeDay(r.updatedAt) : ''}
                    onDelete={() => setPending(r)}
                  />
                ))}
              </div>
            </div>
          </div>
        ) : (
          <div style={{ borderTop: '1px solid #ECECEF', padding: '40px 24px 48px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 10 }}>
            <img src="/brand/mascota.png" alt="Mascota de Monetize" style={{ width: 260, height: 'auto', display: 'block', borderRadius: 20 }} />
            <p style={{ fontSize: 20, fontWeight: 800, letterSpacing: '-0.02em', marginTop: 8 }}>
              {total ? 'No encontramos ese recurso' : 'Aún no tienes recursos'}
            </p>
            <p style={{ fontSize: 15, color: '#4F4F57', maxWidth: 380, lineHeight: 1.5 }}>
              {total ? 'Prueba con otro nombre, palabra clave o con parte del enlace.' : 'Crea tu primera guía y obtén un enlace listo para pegar en ManyChat.'}
            </p>
            <Link href="/admin/nuevo" className="btn btn-p btn-sm" style={{ height: 44, marginTop: 8 }}>
              <I.plus size={18} sw={2.2} />
              Crear recurso
            </Link>
          </div>
        )}
      </section>

      {pending && (
        <ConfirmDialog
          icon={<I.trash size={22} />}
          title={<>¿Eliminar «{plainTitle(pending.title)}»?</>}
          text="Su enlace dejará de funcionar en ManyChat y en cualquier lugar donde lo hayas compartido. Esta acción no se puede deshacer."
          confirmLabel="Eliminar recurso"
          busy={deleting}
          onCancel={() => !deleting && setPending(null)}
          onConfirm={confirmDelete}
        />
      )}
      {error && (
        <div role="alert" className="toast err fade">
          {error}
        </div>
      )}
    </main>
  );
}

function ResourceRow({ r, first, baseUrl, updated, onDelete }: { r: Row; first: boolean; baseUrl: string; updated: string; onDelete: () => void }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const title = plainTitle(r.title);
  const url = `${baseUrl}/${r.slug}`;
  const display = url.replace(/^https?:\/\//, '');

  const copy = async () => {
    await copyText(url);
    setCopied(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 1800);
  };

  const mod = (on: boolean, label: string, icon: React.ReactNode) =>
    on && (
      <span title={label} style={{ width: 30, height: 30, borderRadius: 9, background: '#F3F3F5', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#3A3A40' }}>
        {icon}
        <span className="sr">{label}</span>
      </span>
    );

  const btn: React.CSSProperties = {
    display: 'inline-flex',
    alignItems: 'center',
    gap: 7,
    height: 40,
    padding: '0 13px',
    borderRadius: 11,
    border: '1px solid #E2E2E6',
    background: '#FFFFFF',
    color: '#0B0B0C',
    font: 'inherit',
    fontSize: 14,
    fontWeight: 700,
    cursor: 'pointer',
    textDecoration: 'none',
    whiteSpace: 'nowrap',
  };
  const square: React.CSSProperties = { ...btn, width: 40, padding: 0, justifyContent: 'center', border: '1px solid #E7E7EA', flex: 'none' };

  return (
    <div
      className="rr"
      style={{
        display: 'grid',
        gridTemplateColumns: GRID,
        alignItems: 'center',
        gap: 16,
        padding: '16px 24px',
        background: '#FFFFFF',
        borderTop: first ? 0 : '1px solid #F0F0F2',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, minWidth: 0 }}>
        <span style={{ width: 72, height: 52, borderRadius: 12, overflow: 'hidden', background: '#F3F3F5', border: '1px solid #ECECEF', flex: 'none', display: 'block', position: 'relative' }}>
          {r.thumb ? (
            <img src={r.thumb} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />
          ) : (
            <DefaultThumb />
          )}
        </span>
        <div style={{ minWidth: 0 }}>
          <p style={{ margin: 0, fontSize: 15.5, fontWeight: 700, letterSpacing: '-0.01em', lineHeight: 1.3 }}>{title}</p>
          <p className="mono" style={{ margin: '4px 0 0', fontSize: 13, color: '#5C5C64', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
            {display}
          </p>
        </div>
      </div>
      <div>
        <span
          className="mono"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            height: 30,
            padding: '0 10px',
            borderRadius: 8,
            background: '#F3F3F5',
            border: '1px solid #E7E7EA',
            fontSize: 12.5,
            fontWeight: 600,
            color: '#0B0B0C',
            letterSpacing: '.02em',
            maxWidth: '100%',
            overflow: 'hidden',
          }}
        >
          <I.tag size={14} />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{r.keyword}</span>
        </span>
      </div>
      <div style={{ display: 'flex', gap: 5, flexWrap: 'wrap' }}>
        {mod(r.mods.video, 'Video', <I.video size={16} />)}
        {mod(r.mods.modules, 'Módulos', <I.list size={16} />)}
        {mod(r.mods.checklist, 'Checklist', <I.checkbox size={16} />)}
        {mod(r.mods.whatsapp, 'WhatsApp', <I.whatsapp size={16} />)}
      </div>
      <p style={{ margin: 0, fontSize: 14, color: '#3A3A40' }}>{updated}</p>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
        <a href={`/${r.slug}`} target="_blank" rel="noopener noreferrer" className="rr-i" aria-label={`Ver ${title}`} title="Ver recurso" style={square}>
          <I.eye size={18} />
        </a>
        <Link href={`/admin/${r.id}`} className="rr-b" style={btn}>
          <I.pencil size={16} />
          Editar
        </Link>
        {copied ? (
          <button type="button" onClick={copy} aria-live="polite" style={{ ...btn, width: 142, justifyContent: 'center', background: '#E8F6EE', borderColor: '#BDE5CC', color: '#11683A' }}>
            <I.check size={16} />
            Copiado
          </button>
        ) : (
          <button type="button" className="rr-b" onClick={copy} style={{ ...btn, width: 142, justifyContent: 'center' }}>
            <I.link size={16} />
            Copiar enlace
          </button>
        )}
        <button type="button" className="rr-d" onClick={onDelete} aria-label={`Eliminar ${title}`} title="Eliminar" style={square}>
          <I.trash size={18} />
        </button>
      </div>
    </div>
  );
}
