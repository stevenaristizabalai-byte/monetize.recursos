'use client';

import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, useTransition } from 'react';
import { I } from '../icons';
import { useNavGuard } from '../admin/AdminShell';
import { DefaultThumb, PlayBadge } from '../guide/Thumb';
import { Preview } from './Preview';
import { ImageUpload } from './ImageUpload';
import { AddButton, AutoTextarea, Divider, Hint, Label, Overline, Section, Switch, ToggleRow } from './ui';
import { saveResource } from '@/app/admin/actions';
import { copyText } from '@/lib/clipboard';
import {
  checkUniqueness,
  cleanSlug,
  newModule,
  normalizeKeyword,
  normalizeSectionOrder,
  normalizeSlugInput,
  plainTitle,
  safeHref,
  slugFromTitle,
  uid,
  type ChecklistItem,
  type LearnItem,
  type Module,
  type Prompt,
  type ResourceInput,
  type ResourceRef,
  type SectionId,
  type ToggleKey,
  youtubeInfo,
} from '@/lib/resource';

type SectionKey = 'info' | SectionId;
type StrKey = { [K in keyof ResourceInput]: ResourceInput[K] extends string ? K : never }[keyof ResourceInput];

const SAVE_BLOCKED = 'No se puede guardar: revisa la palabra clave y el enlace en Información.';

export function Editor({ id: initialId, initial, others, baseUrl }: { id: string | null; initial: ResourceInput; others: ResourceRef[]; baseUrl: string }) {
  const guard = useNavGuard();
  const [id, setId] = useState(initialId);
  const [r, setR] = useState<ResourceInput>(initial);
  const [savedSnap, setSavedSnap] = useState(() => JSON.stringify(initial));
  const [slugTouched, setSlugTouched] = useState(!!initialId);
  const [publishedSlug, setPublishedSlug] = useState<string | null>(initialId ? initial.slug : null);
  const [secOpen, setSecOpen] = useState<Partial<Record<SectionKey, boolean>>>({});
  const [editMod, setEditMod] = useState<string | null>(null);
  const [saveErr, setSaveErr] = useState<string | null>(null);
  const [toast, setToast] = useState<{ msg: string; err?: boolean } | null>(null);
  const [linkCopied, setLinkCopied] = useState(false);
  const [saving, startSave] = useTransition();
  const timers = useRef<Record<string, ReturnType<typeof setTimeout>>>({});

  const snap = useMemo(() => JSON.stringify(r), [r]);
  const dirty = snap !== savedSnap;
  useEffect(() => guard.setDirty(dirty), [dirty, guard]);

  // Copia de seguridad en este navegador de lo que aún no se ha guardado,
  // para recuperarlo si la página se recarga o se cierra por un error.
  // "Crear recurso" no guarda copia: siempre arranca limpio y con todo apagado.
  useEffect(() => {
    if (!dirty || !id) return;
    const t = setTimeout(() => writeDraft(id, snap), 400);
    return () => clearTimeout(t);
  }, [dirty, id, snap]);
  const restored = useRef(false);
  useEffect(() => {
    if (restored.current) return;
    restored.current = true;
    if (!initialId) {
      clearDraft(null);
      return;
    }
    const draft = readDraft(initialId);
    if (draft && draft !== JSON.stringify(initial)) {
      try {
        const d = JSON.parse(draft) as ResourceInput;
        setR({ ...initial, ...d, toggles: { ...initial.toggles, ...d.toggles }, sectionOrder: normalizeSectionOrder(d.sectionOrder ?? initial.sectionOrder) });
        setToast({ msg: 'Recuperamos los cambios que no habías guardado.' });
        setTimeout(() => setToast(null), 4500);
      } catch {
        clearDraft(initialId);
      }
    }
  }, [initial, initialId]);
  useEffect(() => () => guard.setDirty(false), [guard]);
  useEffect(() => {
    const t = timers.current;
    return () => Object.values(t).forEach(clearTimeout);
  }, []);

  const flash = (key: string, fn: () => void, ms = 1800) => {
    clearTimeout(timers.current[key]);
    timers.current[key] = setTimeout(fn, ms);
  };
  const showToast = (msg: string, err = false) => {
    setToast({ msg, err });
    flash('toast', () => setToast(null), 3500);
  };

  /* ——— Actualizaciones de estado ——— */

  const set = <K extends keyof ResourceInput>(k: K, v: ResourceInput[K]) => setR((s) => ({ ...s, [k]: v }));
  const onStr = (k: StrKey) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => set(k, e.target.value);
  const toggle = (k: ToggleKey) => setR((s) => ({ ...s, toggles: { ...s.toggles, [k]: !s.toggles[k] } }));

  const onTitle = (e: React.ChangeEvent<HTMLTextAreaElement>) => {
    const title = e.target.value;
    setR((s) => ({ ...s, title, slug: slugTouched ? s.slug : slugFromTitle(title) }));
  };
  const onKeyword = (e: React.ChangeEvent<HTMLInputElement>) => {
    set('keyword', normalizeKeyword(e.target.value));
    setSaveErr(null);
  };
  const onSlug = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSlugTouched(true);
    set('slug', normalizeSlugInput(e.target.value));
    setSaveErr(null);
  };

  const editList = <T extends { id: string }>(k: 'learn' | 'checklist', fn: (list: T[]) => T[]) =>
    setR((s) => ({ ...s, [k]: fn(s[k] as unknown as T[]) }));
  const editModules = (fn: (ms: Module[]) => Module[]) => setR((s) => ({ ...s, modules: fn(s.modules) }));
  const patchModule = (mid: string, patch: Partial<Module>) => editModules((ms) => ms.map((m) => (m.id === mid ? { ...m, ...patch } : m)));
  const patchPrompt = (mid: string, pid: string, patch: Partial<Prompt>) =>
    editModules((ms) => ms.map((m) => (m.id === mid ? { ...m, prompts: m.prompts.map((p) => (p.id === pid ? { ...p, ...patch } : p)) } : m)));
  const moveModule = (mid: string, d: -1 | 1) =>
    editModules((ms) => {
      const i = ms.findIndex((m) => m.id === mid);
      const j = i + d;
      if (i < 0 || j < 0 || j >= ms.length) return ms;
      const next = ms.slice();
      [next[i], next[j]] = [next[j], next[i]];
      return next;
    });

  /* ——— Validaciones ——— */

  const uniq = useMemo(() => checkUniqueness(r.keyword, r.slug, others, id), [r.keyword, r.slug, others, id]);
  const slug = cleanSlug(r.slug);
  const kwEmpty = !r.keyword;
  const slugEmpty = !slug;
  const blocked = kwEmpty || slugEmpty || !!uniq.keywordOwner || !!uniq.slugOwner || uniq.slugReserved;
  const url = `${baseUrl}/${slug || 'nuevo-recurso'}`;
  const displayUrl = url.replace(/^https?:\/\//, '');
  const displayPrefix = `${baseUrl.replace(/^https?:\/\//, '')}/`;
  const waErr = r.toggles.buttons && r.toggles.waBtn ? (!r.waUrl.trim() ? 'empty' : !safeHref(r.waUrl) ? 'invalid' : null) : null;
  const comErr = r.toggles.buttons && r.toggles.community ? (!r.communityUrl.trim() ? 'empty' : !safeHref(r.communityUrl) ? 'invalid' : null) : null;

  /* ——— Guardar ——— */

  const save = useCallback(() => {
    if (saving) return;
    if (blocked) {
      setSaveErr(SAVE_BLOCKED);
      setSecOpen((s) => ({ ...s, info: true }));
      requestAnimationFrame(() => document.getElementById('sec-info')?.scrollIntoView({ behavior: 'smooth', block: 'start' }));
      return;
    }
    const payload: ResourceInput = { ...r, slug };
    startSave(async () => {
      let res: Awaited<ReturnType<typeof saveResource>>;
      try {
        res = await saveResource(id, payload);
      } catch (e) {
        // Un fallo de red o del servidor no debe tirar la página ni perder lo escrito.
        console.error('saveResource', e);
        setSaveErr(NETWORK_ERROR);
        showToast(NETWORK_ERROR, true);
        return;
      }
      if (!res.ok) {
        setSaveErr(res.field ? SAVE_BLOCKED : res.message);
        if (res.field) setSecOpen((s) => ({ ...s, info: true }));
        else showToast(res.message, true);
        return;
      }
      const { id: newId, createdAt: _c, updatedAt: _u, ...saved } = res.resource;
      setSaveErr(null);
      setR(saved);
      setSavedSnap(JSON.stringify(saved));
      setSlugTouched(true);
      setPublishedSlug(saved.slug);
      if (!id) {
        setId(newId);
        // Cambia la URL a la de edición sin recargar ni perder el estado.
        window.history.replaceState(null, '', `/admin/${newId}`);
      }
      clearDraft(id);
      if (!id) clearDraft(newId);
      showToast(id ? 'Cambios guardados.' : 'Recurso creado. Ya puedes compartir su enlace.');
    });
  }, [blocked, id, r, saving, slug]);

  // Ctrl/Cmd + S para guardar.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 's') {
        e.preventDefault();
        save();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [save]);

  const copyLink = async () => {
    await copyText(url);
    setLinkCopied(true);
    flash('link', () => setLinkCopied(false));
  };

  /* ——— Reordenar secciones arrastrando ——— */
  // Mientras se arrastra, las secciones se ven cerradas (más fácil de mover) y la
  // tarjeta sigue al puntero; al soltar vuelven a abrirse las que estaban abiertas.

  const listRef = useRef<HTMLDivElement>(null);
  const [dragKey, setDragKey] = useState<SectionId | null>(null);
  const drag = useRef<{ key: SectionId; grabDY: number; y: number; ty: number; raf: number } | null>(null);

  const cardOf = (k: SectionId) => listRef.current?.querySelector<HTMLElement>(`[data-sec="${k}"]`) ?? null;
  const moveSection = (k: SectionId, to: number) =>
    setR((s) => {
      const from = s.sectionOrder.indexOf(k);
      if (from < 0 || to < 0 || to >= s.sectionOrder.length || from === to) return s;
      const next = s.sectionOrder.filter((x) => x !== k);
      next.splice(to, 0, k);
      return { ...s, sectionOrder: next };
    });

  /** Coloca la tarjeta bajo el puntero y la cambia de lugar si pasó la mitad de otra. */
  const follow = useCallback(() => {
    const d = drag.current;
    const el = d && cardOf(d.key);
    if (!d || !el || !listRef.current) return;
    const natural = el.getBoundingClientRect().top - d.ty;
    d.ty = d.y - d.grabDY - natural;
    el.style.transform = `translateY(${d.ty}px)`;
    const center = d.y - d.grabDY + el.offsetHeight / 2;
    const others = [...listRef.current.querySelectorAll<HTMLElement>('[data-sec]')].filter((x) => x !== el);
    const to = others.filter((x) => {
      const b = x.getBoundingClientRect();
      return b.top + b.height / 2 < center;
    }).length;
    moveSection(d.key, to);
  }, []);
  // Después de cada cambio de orden la tarjeta cambia de sitio: se vuelve a colocar bajo el puntero.
  useLayoutEffect(() => {
    if (dragKey) follow();
  }, [dragKey, r.sectionOrder, follow]);

  const endDrag = () => {
    const d = drag.current;
    if (!d) return;
    cancelAnimationFrame(d.raf);
    const el = cardOf(d.key);
    if (el) el.style.transform = '';
    drag.current = null;
    document.body.style.userSelect = '';
    setDragKey(null);
    requestAnimationFrame(() => cardOf(d.key)?.scrollIntoView({ behavior: 'smooth', block: 'nearest' }));
  };

  const handle = (k: SectionId) => ({
    label: `Mover sección. Arrástrala o usa las flechas arriba y abajo.`,
    dragging: dragKey === k,
    onPointerDown: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (e.button !== 0 || drag.current) return;
      const el = cardOf(k);
      if (!el) return;
      e.preventDefault();
      e.currentTarget.setPointerCapture(e.pointerId);
      // Distancia del puntero al borde superior del encabezado (se mantiene al cerrar las secciones).
      drag.current = { key: k, grabDY: e.clientY - el.getBoundingClientRect().top, y: e.clientY, ty: 0, raf: 0 };
      document.body.style.userSelect = 'none';
      setDragKey(k);
      // Si el puntero se acerca al borde de la ventana, la página se desplaza sola.
      const tick = () => {
        const d = drag.current;
        if (!d) return;
        const edge = 80;
        const v = d.y < edge ? -(edge - d.y) / 4 : d.y > window.innerHeight - edge ? (d.y - (window.innerHeight - edge)) / 4 : 0;
        if (v) {
          window.scrollBy(0, v);
          follow();
        }
        d.raf = requestAnimationFrame(tick);
      };
      drag.current.raf = requestAnimationFrame(tick);
    },
    onPointerMove: (e: React.PointerEvent<HTMLButtonElement>) => {
      if (!drag.current) return;
      drag.current.y = e.clientY;
      follow();
    },
    onPointerUp: endDrag,
    onPointerCancel: endDrag,
    onKeyDown: (e: React.KeyboardEvent<HTMLButtonElement>) => {
      const d = e.key === 'ArrowUp' ? -1 : e.key === 'ArrowDown' ? 1 : 0;
      if (!d) return;
      e.preventDefault();
      const target = e.currentTarget;
      moveSection(k, r.sectionOrder.indexOf(k) + d);
      requestAnimationFrame(() => {
        target.focus();
        target.scrollIntoView({ block: 'nearest' });
      });
    },
  });

  const sec = (k: SectionKey) => ({
    open: !!secOpen[k] && !(dragKey && k !== 'info'),
    onToggleOpen: () => setSecOpen((s) => ({ ...s, [k]: !s[k] })),
  });
  const ctaMode = r.ctaImage === null ? 'mascot' : r.ctaImage ? 'custom' : 'none';
  const t = r.toggles;
  const isSaved = !!id && !dirty;

  const content: Record<SectionId, React.ReactNode> = {
    video: (
          <Section icon={<I.video size={20} />} title="Video" subtitle="Video de YouTube, o imagen con enlace a Loom o Vimeo." enabled={t.video} onToggleEnabled={() => toggle('video')} {...sec('video')}
            handle={handle('video')}>
            <div>
              <Label htmlFor="f-vUrl">Enlace del video</Label>
              <input id="f-vUrl" className={r.videoUrl && !safeHref(r.videoUrl) ? 'inp err' : 'inp'} value={r.videoUrl} onChange={onStr('videoUrl')} placeholder="Pega el enlace de YouTube, Loom o Vimeo" inputMode="url" />
              {r.videoUrl && !safeHref(r.videoUrl) && <Hint error>Este enlace no es válido.</Hint>}
            </div>
            {youtubeInfo(r.videoUrl) ? (
              <Hint>Con un enlace de YouTube se muestra el video directamente: empieza solo, en silencio, con el botón de reproducir encima. No necesita imagen.</Hint>
            ) : (
            <>
            <div>
              <Label>Imagen del video</Label>
              <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                <div style={{ position: 'relative', width: 220, aspectRatio: '16 / 9', borderRadius: 14, overflow: 'hidden', border: '1px solid #ECECEF', flex: 'none' }}>
                  {r.videoThumb ? (
                    <img src={r.videoThumb} alt="Imagen del video" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <DefaultThumb />
                  )}
                  {t.playBtn && (
                    <span style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }}>
                      <PlayBadge size={44} icon={20} />
                    </span>
                  )}
                </div>
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <p style={{ fontSize: 13.5, color: '#4F4F57', lineHeight: 1.5 }}>Al tocarla, se abre el video.</p>
                  <div style={{ display: 'flex', gap: 8 }}>
                    <ImageUpload label="Subir imagen" onUploaded={(u) => set('videoThumb', u)} onError={(m) => showToast(m, true)} />
                    {r.videoThumb && (
                      <button type="button" className="btn btn-g btn-sm" style={{ height: 42 }} onClick={() => set('videoThumb', null)}>
                        Quitar
                      </button>
                    )}
                  </div>
                  <p style={{ fontSize: 12.5, color: '#5C5C64' }}>JPG o PNG · 1280 × 720 px recomendado</p>
                </div>
              </div>
            </div>
            <ToggleRow title="Botón de reproducir" text="Círculo translúcido encima de la imagen." on={t.playBtn} label="Mostrar botón de reproducir" onToggle={() => toggle('playBtn')} />
            </>
            )}
          </Section>
    ),
    learn: (
          <Section icon={<I.list size={20} />} title="Lo que aprenderás" subtitle="Lista con viñetas que aparece debajo del video." enabled={t.learn} onToggleEnabled={() => toggle('learn')} {...sec('learn')}
            handle={handle('learn')}>
            <div>
              <Label htmlFor="f-learnTitle">Título de la sección</Label>
              <AutoTextarea single id="f-learnTitle" value={r.learnTitle} onChange={onStr('learnTitle')} placeholder="Ej. Lo que aprenderás" />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <p className="lbl" style={{ margin: 0 }}>Puntos</p>
              {r.learn.map((it, i) => (
                <div key={it.id} style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <span aria-hidden="true" style={{ width: 26, display: 'flex', justifyContent: 'center', flex: 'none' }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#0B0B0C', display: 'block' }} />
                  </span>
                  <label className="sr" htmlFor={`lr-${it.id}`}>Punto {i + 1}</label>
                  <AutoTextarea
                    single
                    id={`lr-${it.id}`}
                    value={it.text}
                    onChange={(e) => editList<LearnItem>('learn', (l) => l.map((x) => (x.id === it.id ? { ...x, text: e.target.value } : x)))}
                    placeholder="Qué aprenderá la persona"
                  />
                  <button type="button" className="ib bare" onClick={() => editList<LearnItem>('learn', (l) => l.filter((x) => x.id !== it.id))} aria-label={`Eliminar punto ${i + 1}`}>
                    <I.x size={18} />
                  </button>
                </div>
              ))}
            </div>
            <AddButton onClick={() => editList<LearnItem>('learn', (l) => [...l, { id: uid('l'), text: '' }])}>Agregar punto</AddButton>
          </Section>
    ),
    checklist: (
          <Section icon={<I.checkbox size={20} />} title="Checklist" subtitle="Pasos que la persona puede ir marcando." enabled={t.checklist} onToggleEnabled={() => toggle('checklist')} {...sec('checklist')}
            handle={handle('checklist')}>
            <div>
              <Label htmlFor="f-ckTitle">Título de la checklist</Label>
              <AutoTextarea single id="f-ckTitle" value={r.checklistTitle} onChange={onStr('checklistTitle')} placeholder="Ej. Checklist para empezar" />
            </div>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <p className="lbl" style={{ margin: 0 }}>Pasos</p>
              {r.checklist.map((it, i) => {
                const patch = (p: Partial<ChecklistItem>) => editList<ChecklistItem>('checklist', (l) => l.map((x) => (x.id === it.id ? { ...x, ...p } : x)));
                return (
                  <div key={it.id} style={{ border: '1px solid #ECECEF', borderRadius: 14, padding: 10, background: '#FCFCFC', display: 'flex', flexDirection: 'column', gap: 8 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ color: '#A1A1A8' }} aria-hidden="true">
                        <I.grip size={17} />
                      </span>
                      <label className="sr" htmlFor={`ci-${it.id}`}>Título del paso {i + 1}</label>
                      <AutoTextarea single id={`ci-${it.id}`} value={it.text} onChange={(e) => patch({ text: e.target.value })} placeholder="Título del paso" style={{ fontWeight: 700 }} />
                      <button type="button" className="ib bare" onClick={() => editList<ChecklistItem>('checklist', (l) => l.filter((x) => x.id !== it.id))} aria-label={`Eliminar paso ${i + 1}`}>
                        <I.x size={18} />
                      </button>
                    </div>
                    <label className="sr" htmlFor={`cd-${it.id}`}>Detalle del paso {i + 1}</label>
                    <textarea
                      id={`cd-${it.id}`}
                      className="inp pbox"
                      rows={2}
                      value={it.detail}
                      onChange={(e) => patch({ detail: e.target.value })}
                      placeholder="Explica mejor este paso (opcional). Se despliega hacia abajo."
                      style={{ fontSize: 14, marginLeft: 27, width: 'calc(100% - 27px)' }}
                    />
                  </div>
                );
              })}
            </div>
            <AddButton onClick={() => editList<ChecklistItem>('checklist', (l) => [...l, { id: uid('i'), text: '', detail: '' }])}>Agregar paso</AddButton>
          </Section>
    ),
    modules: (
          <Section
            icon={<I.list size={20} />}
            title="Guía por módulos"
            subtitle="Lecciones desplegables que la persona marca como completadas. Cada una puede llevar prompts."
            enabled={t.modules}
            onToggleEnabled={() => toggle('modules')}
            switchLabel="Incluir Guía por módulos"
            {...sec('modules')}
            handle={handle('modules')}
          >
            {r.modules.map((m, i) => {
              const open = editMod === m.id;
              return (
                <div key={m.id} style={{ border: '1px solid #ECECEF', borderRadius: 16, background: '#FCFCFC', overflow: 'hidden' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 10px 10px 14px' }}>
                    <button
                      type="button"
                      onClick={() => setEditMod(open ? null : m.id)}
                      aria-expanded={open}
                      aria-label={`Editar módulo ${i + 1}`}
                      style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'center', gap: 10, minHeight: 36, textAlign: 'left', border: 0, background: 'transparent', padding: 0, cursor: 'pointer', font: 'inherit', color: '#0B0B0C' }}
                    >
                      <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', height: 28, padding: '0 10px', borderRadius: 8, background: '#0B0B0C', color: '#FFFFFF', fontSize: 12.5, fontWeight: 800, flex: 'none' }}>
                        Módulo {i + 1}
                      </span>
                      <span style={{ fontSize: 14, fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis', color: m.title ? '#0B0B0C' : '#8B8B93' }}>
                        {m.title.trim() ? plainTitle(m.title) : 'Sin título'}
                      </span>
                    </button>
                    <button type="button" className="ib bare" onClick={() => moveModule(m.id, -1)} disabled={i === 0} aria-label="Subir módulo" style={{ width: 34, height: 34 }}>
                      <I.chevUp size={17} />
                    </button>
                    <button type="button" className="ib bare" onClick={() => moveModule(m.id, 1)} disabled={i === r.modules.length - 1} aria-label="Bajar módulo" style={{ width: 34, height: 34 }}>
                      <I.chevDown size={17} />
                    </button>
                    <button type="button" className="ib bare" onClick={() => editModules((ms) => ms.filter((x) => x.id !== m.id))} aria-label={`Eliminar módulo ${i + 1}`} style={{ width: 34, height: 34 }}>
                      <I.trash size={17} />
                    </button>
                  </div>
                  {open && (
                    <div className="fade" style={{ padding: '14px 14px 16px', display: 'flex', flexDirection: 'column', gap: 14, borderTop: '1px solid #F0F0F2' }}>
                      <div>
                        <Label htmlFor={`mt-${m.id}`}>Título del módulo</Label>
                        <AutoTextarea single id={`mt-${m.id}`} value={m.title} onChange={(e) => patchModule(m.id, { title: e.target.value })} placeholder="Ej. Instala Claude Code" />
                      </div>
                      <div>
                        <Label htmlFor={`mv-${m.id}`} optional>Video del módulo</Label>
                        <input
                          id={`mv-${m.id}`}
                          className={m.videoUrl && !safeHref(m.videoUrl) ? 'inp err' : 'inp'}
                          value={m.videoUrl ?? ''}
                          onChange={(e) => patchModule(m.id, { videoUrl: e.target.value })}
                          placeholder="Pega un enlace de YouTube, Loom o Vimeo"
                          inputMode="url"
                        />
                        {m.videoUrl && !safeHref(m.videoUrl) ? (
                          <Hint error>Este enlace no es válido.</Hint>
                        ) : (
                          <Hint>Se muestra dentro del módulo, arriba del contenido. Déjalo vacío si no lleva video.</Hint>
                        )}
                      </div>
                      {!!m.videoUrl?.trim() && (
                        <>
                          <div>
                            <Label optional>Imagen del video</Label>
                            <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
                              <div style={{ position: 'relative', width: 200, aspectRatio: '16 / 9', borderRadius: 14, overflow: 'hidden', border: '1px solid #ECECEF', flex: 'none' }}>
                                {m.videoThumb ? (
                                  <img src={m.videoThumb} alt="Imagen del video del módulo" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : youtubeInfo(m.videoUrl) ? (
                                  <img src={`https://i.ytimg.com/vi/${youtubeInfo(m.videoUrl)!.id}/hqdefault.jpg`} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
                                ) : (
                                  <DefaultThumb />
                                )}
                                {m.playBtn !== false && (
                                  <span style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }}>
                                    <PlayBadge size={44} icon={20} />
                                  </span>
                                )}
                              </div>
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <p style={{ fontSize: 13.5, color: '#4F4F57', lineHeight: 1.5 }}>Al tocarla, se abre el video.</p>
                                <div style={{ display: 'flex', gap: 8 }}>
                                  <ImageUpload label="Subir imagen" onUploaded={(u) => patchModule(m.id, { videoThumb: u })} onError={(msg) => showToast(msg, true)} />
                                  {m.videoThumb && (
                                    <button type="button" className="btn btn-g btn-sm" style={{ height: 42 }} onClick={() => patchModule(m.id, { videoThumb: null })}>
                                      Quitar
                                    </button>
                                  )}
                                </div>
                                <p style={{ fontSize: 12.5, color: '#5C5C64' }}>JPG o PNG · 1280 × 720 px recomendado</p>
                              </div>
                            </div>
                          </div>
                          <ToggleRow
                            title="Botón de reproducir"
                            text="Círculo translúcido encima de la imagen."
                            on={m.playBtn !== false}
                            label={`Mostrar botón de reproducir en el video del módulo ${i + 1}`}
                            onToggle={() => patchModule(m.id, { playBtn: m.playBtn === false })}
                          />
                        </>
                      )}
                      <div>
                        <Label htmlFor={`mb-${m.id}`}>Contenido de la lección</Label>
                        <textarea id={`mb-${m.id}`} className="inp pbox" rows={4} value={m.body} onChange={(e) => patchModule(m.id, { body: e.target.value })} placeholder="Explica el paso, da instrucciones o agrega enlaces" style={{ height: 112 }} />
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                        <p className="lbl" style={{ margin: 0 }}>
                          Prompts de este módulo <span style={{ fontWeight: 500, color: '#5C5C64' }}>(opcional)</span>
                        </p>
                        {m.prompts.map((p, pi) => (
                          <div key={p.id} style={{ border: '1px solid #ECECEF', borderRadius: 12, padding: 10, background: '#FFFFFF', display: 'flex', flexDirection: 'column', gap: 8 }}>
                            {pi > 0 && (
                              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                                <label className="lbl" htmlFor={`pi-${p.id}`} style={{ margin: 0, fontSize: 13 }}>
                                  Texto antes del prompt <span style={{ fontWeight: 500, color: '#5C5C64' }}>(opcional)</span>
                                </label>
                                <textarea id={`pi-${p.id}`} className="inp pbox" rows={2} value={p.intro} onChange={(e) => patchPrompt(m.id, p.id, { intro: e.target.value })} placeholder="Explica para qué sirve o cómo usar este prompt" style={{ fontSize: 14 }} />
                              </div>
                            )}
                            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                              <span style={{ color: '#5C5C64' }}>
                                <I.code size={17} />
                              </span>
                              <label className="sr" htmlFor={`pt-${p.id}`}>Nombre del prompt</label>
                              <AutoTextarea single id={`pt-${p.id}`} value={p.title} onChange={(e) => patchPrompt(m.id, p.id, { title: e.target.value })} placeholder="Nombre del prompt" style={{ fontWeight: 700 }} />
                              <button
                                type="button"
                                className="ib bare"
                                onClick={() => patchModule(m.id, { prompts: m.prompts.filter((q) => q.id !== p.id) })}
                                aria-label="Eliminar prompt"
                                style={{ width: 36, height: 36 }}
                              >
                                <I.x size={17} />
                              </button>
                            </div>
                            <label className="sr" htmlFor={`pb-${p.id}`}>Texto del prompt</label>
                            <textarea id={`pb-${p.id}`} className="inp mono pbox" rows={4} value={p.body} onChange={(e) => patchPrompt(m.id, p.id, { body: e.target.value })} placeholder="Escribe o pega el prompt" style={{ fontSize: 12.5, height: 104 }} />
                          </div>
                        ))}
                        <AddButton ghost onClick={() => patchModule(m.id, { prompts: [...m.prompts, { id: uid('q'), intro: '', title: '', body: '' }] })}>
                          Agregar prompt
                        </AddButton>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', gap: 8, borderTop: '1px solid #F0F0F2', paddingTop: 14 }}>
                        <p className="lbl" style={{ margin: 0 }}>
                          Nota al final del módulo <span style={{ fontWeight: 500, color: '#5C5C64' }}>(opcional)</span>
                        </p>
                        <label className="sr" htmlFor={`tt-${m.id}`}>Título de la nota</label>
                        <AutoTextarea single id={`tt-${m.id}`} value={m.tipTitle} onChange={(e) => patchModule(m.id, { tipTitle: e.target.value })} placeholder="Ej. Antes de continuar, Sugerencia, Revísalo" style={{ fontWeight: 700 }} />
                        <label className="sr" htmlFor={`tx-${m.id}`}>Texto de la nota</label>
                        <textarea id={`tx-${m.id}`} className="inp pbox" rows={2} value={m.tipText} onChange={(e) => patchModule(m.id, { tipText: e.target.value })} placeholder="Un consejo o algo que la persona debe revisar antes de pasar al siguiente módulo" style={{ fontSize: 14 }} />
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
            <AddButton
              onClick={() => {
                const nm = newModule();
                editModules((ms) => [...ms, nm]);
                setEditMod(nm.id);
              }}
            >
              Agregar módulo
            </AddButton>
            <Divider margin="4px 0" />
            <Overline>AL TERMINAR LOS MÓDULOS</Overline>
            <ToggleRow title="Conclusión" text="Tarjeta negra con el cierre de la guía." on={t.con} label="Mostrar conclusión" onToggle={() => toggle('con')} />
            {t.con && (
              <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <Label htmlFor="f-conTitle">Título de la conclusión</Label>
                  <AutoTextarea single id="f-conTitle" value={r.conTitle} onChange={onStr('conTitle')} placeholder="Ej. ¡Terminaste la guía!" />
                </div>
                <div>
                  <Label htmlFor="f-conText">Texto de la conclusión</Label>
                  <AutoTextarea id="f-conText" rows={3} value={r.conText} onChange={onStr('conText')} placeholder="Resume lo que logró la persona y cuál es su siguiente paso" />
                </div>
              </div>
            )}
            <ToggleRow title="Ayuda" text="Qué hacer si algo salió mal." on={t.fix} label="Mostrar ayuda" onToggle={() => toggle('fix')} />
            {t.fix && (
              <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
                <div>
                  <Label htmlFor="f-fixTitle">Título de ayuda</Label>
                  <AutoTextarea single id="f-fixTitle" value={r.fixTitle} onChange={onStr('fixTitle')} placeholder="Ej. ¿Algo salió mal?" />
                </div>
                <div>
                  <Label htmlFor="f-fixText">Texto de ayuda</Label>
                  <AutoTextarea id="f-fixText" rows={3} value={r.fixText} onChange={onStr('fixText')} placeholder="Qué hacer si algo no funcionó" />
                </div>
              </div>
            )}
          </Section>
    ),
    whatsapp: (
          <Section
            icon={<I.check size={20} />}
            title="Cierre"
            subtitle="Imagen y mensaje final de la guía."
            enabled={t.whatsapp}
            onToggleEnabled={() => toggle('whatsapp')}
            {...sec('whatsapp')}
            handle={handle('whatsapp')}
          >
            <Overline>IMAGEN DEL CIERRE</Overline>
            <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
              <div style={{ width: 220, height: 110, borderRadius: 14, overflow: 'hidden', border: '1px solid #ECECEF', background: '#F4F4F4', flex: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                {ctaMode === 'mascot' && <img src="/brand/mascota.png" alt="Imagen actual: mascota de Monetize" style={{ width: '100%', height: '100%', objectFit: 'cover', objectPosition: 'center 20%', display: 'block' }} />}
                {ctaMode === 'custom' && <img src={r.ctaImage!} alt="Imagen del cierre" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
                {ctaMode === 'none' && (
                  <span style={{ fontSize: 13, color: '#5C5C64', display: 'flex', alignItems: 'center', gap: 6 }}>
                    <I.eyeOff size={16} />
                    Sin imagen
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                <p style={{ fontSize: 13.5, color: '#4F4F57', lineHeight: 1.5 }}>Aparece arriba del mensaje final.</p>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  <ImageUpload label="Cambiar imagen" onUploaded={(u) => set('ctaImage', u)} onError={(m) => showToast(m, true)} />
                  {ctaMode !== 'none' && (
                    <button type="button" className="btn btn-g btn-sm" style={{ height: 42 }} onClick={() => set('ctaImage', '')}>
                      Quitar
                    </button>
                  )}
                  {ctaMode !== 'mascot' && (
                    <button type="button" className="btn btn-g btn-sm" style={{ height: 42 }} onClick={() => set('ctaImage', null)}>
                      Usar la mascota
                    </button>
                  )}
                </div>
                <p style={{ fontSize: 12.5, color: '#5C5C64' }}>JPG o PNG · horizontal, 1200 × 600 px recomendado</p>
              </div>
            </div>
            <div>
              <Label htmlFor="f-ctaVidUrl" optional>Enlace de video</Label>
              <input id="f-ctaVidUrl" className="inp" value={r.ctaVideoUrl} onChange={onStr('ctaVideoUrl')} placeholder="Pega un enlace de YouTube, Loom o Vimeo" inputMode="url" />
              <Hint>Si lo agregas, al tocar la imagen se abre el video.</Hint>
            </div>
            <ToggleRow title="Botón de reproducir" text="Círculo translúcido encima de la imagen." on={t.ctaPlay} label="Mostrar botón de reproducir en la imagen del cierre" onToggle={() => toggle('ctaPlay')} />
            <Divider />
            <Overline>MENSAJE FINAL</Overline>
            <div>
              <Label htmlFor="f-ctaTitle">Título</Label>
              <AutoTextarea single id="f-ctaTitle" value={r.ctaTitle} onChange={onStr('ctaTitle')} placeholder="Ej. ¿Quieres aprender más?" />
            </div>
            <div>
              <Label htmlFor="f-ctaText">Mensaje</Label>
              <AutoTextarea id="f-ctaText" rows={4} value={r.ctaText} onChange={onStr('ctaText')} placeholder="Invita a la persona a dar el siguiente paso" />
            </div>
          </Section>
    ),
    buttons: (
          <Section
            icon={<I.whatsapp size={20} />}
            title="Botones"
            subtitle="Tu botón de WhatsApp y, si quieres, el de la comunidad. Ponla donde quieras en la guía."
            enabled={t.buttons}
            onToggleEnabled={() => toggle('buttons')}
            {...sec('buttons')}
            handle={handle('buttons')}
          >
            <div>
              <Label htmlFor="f-ctaKicker">Frase destacada</Label>
              <AutoTextarea single id="f-ctaKicker" value={r.ctaKicker} onChange={onStr('ctaKicker')} placeholder="Ej. ¡Sé de los primeros en acceder a Monetize!" />
              <Hint>Opcional. Se muestra en negritas justo antes del botón.</Hint>
            </div>
            <Divider />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <Overline>BOTÓN DE WHATSAPP</Overline>
                <p style={{ fontSize: 13.5, color: '#4F4F57', marginTop: 4 }}>Invitación a tu grupo de WhatsApp.</p>
              </div>
              <Switch on={t.waBtn} label="Mostrar botón de WhatsApp" onToggle={() => toggle('waBtn')} />
            </div>
            {t.waBtn && (
              <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <Label htmlFor="f-waText">Texto del botón</Label>
                  <AutoTextarea single id="f-waText" value={r.waText} onChange={onStr('waText')} />
                </div>
                <div>
                  <Label htmlFor="f-waUrl">Enlace del grupo de WhatsApp</Label>
                  <input id="f-waUrl" className={waErr ? 'inp err' : 'inp'} value={r.waUrl} onChange={onStr('waUrl')} placeholder="https://chat.whatsapp.com/…" aria-invalid={!!waErr} inputMode="url" />
                  {waErr && <Hint error>{waErr === 'empty' ? 'Pega el enlace de invitación del grupo para que el botón funcione.' : 'Este enlace no es válido.'}</Hint>}
                </div>
              </div>
            )}
            <Divider />
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <Overline>SEGUNDO BOTÓN · COMUNIDAD</Overline>
              </div>
              <Switch on={t.community} label="Mostrar segundo botón de comunidad" onToggle={() => toggle('community')} />
            </div>
            {t.community && (
              <div className="fade" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
                <div>
                  <Label htmlFor="f-comText">Texto del botón</Label>
                  <AutoTextarea single id="f-comText" value={r.communityText} onChange={onStr('communityText')} />
                </div>
                <div>
                  <Label htmlFor="f-comUrl">Enlace de la comunidad</Label>
                  <input id="f-comUrl" className={comErr ? 'inp err' : 'inp'} value={r.communityUrl} onChange={onStr('communityUrl')} placeholder="https://…" aria-invalid={!!comErr} inputMode="url" />
                  {comErr && <Hint error>{comErr === 'empty' ? 'Pega el enlace de tu comunidad para que el botón funcione.' : 'Este enlace no es válido.'}</Hint>}
                </div>
              </div>
            )}
          </Section>
    ),
  };

  return (
    <main style={{ flex: 1, minWidth: 0, padding: '32px 48px 56px', display: 'flex', flexDirection: 'column', gap: 24, background: '#FCFCFC', minHeight: '100vh' }}>
      <div className="ed-grid">
        <div style={{ display: 'flex', flexDirection: 'column', gap: 14, minWidth: 0 }}>
          <header style={{ marginBottom: 10, display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 20, flexWrap: 'wrap' }}>
            <div>
              <h1 style={{ fontSize: 32, fontWeight: 800, letterSpacing: '-0.035em', lineHeight: 1.1 }}>{id ? 'Editar recurso' : 'Crear recurso'}</h1>
              {id && <p style={{ fontSize: 15, color: '#5C5C64', marginTop: 6 }}>{plainTitle(r.title)}</p>}
            </div>
            {publishedSlug && (
              <a href={`/${publishedSlug}`} target="_blank" rel="noopener noreferrer" className="btn btn-s btn-sm" style={{ height: 42 }}>
                <I.eye size={17} />
                Ver recurso publicado
              </a>
            )}
          </header>
          {/* ——— Información ——— */}
          <Section id="sec-info" icon={<I.info size={20} />} title="Información" subtitle="Lo primero que verá la persona al abrir tu enlace." {...sec('info')}>
            <div>
              <Label htmlFor="f-kw">Palabra clave</Label>
              <div style={{ position: 'relative' }}>
                <span style={{ position: 'absolute', left: 13, top: 13, color: '#5C5C64' }}>
                  <I.tag size={18} />
                </span>
                <input
                  id="f-kw"
                  className="inp mono"
                  value={r.keyword}
                  onChange={onKeyword}
                  placeholder="Ej. CLAUDE"
                  spellCheck={false}
                  autoComplete="off"
                  aria-describedby="kw-msg"
                  aria-invalid={!!uniq.keywordOwner || (!!saveErr && kwEmpty)}
                  style={{
                    paddingLeft: 40,
                    fontWeight: 600,
                    letterSpacing: '.03em',
                    border: uniq.keywordOwner || (saveErr && kwEmpty) ? '1px solid #D92D20' : '1px solid #E2E2E6',
                  }}
                />
              </div>
              <div id="kw-msg" aria-live="polite">
                {uniq.keywordOwner ? (
                  <Hint error>Esta palabra clave ya la usa «{plainTitle(uniq.keywordOwner.title)}». Elige otra.</Hint>
                ) : saveErr && kwEmpty ? (
                  <Hint error>Escribe la palabra clave que usarás en ManyChat.</Hint>
                ) : (
                  <Hint>La que usarás en ManyChat para enviar este recurso. Sin espacios.</Hint>
                )}
              </div>
            </div>
            <div>
              <Label htmlFor="f-eyebrow">Texto sobre el título</Label>
              <AutoTextarea single id="f-eyebrow" value={r.eyebrow} onChange={onStr('eyebrow')} placeholder="Ej. Guía práctica" />
              <Hint>Aparece en letras pequeñas y delgadas encima del título. Déjalo vacío para ocultarlo.</Hint>
            </div>
            <div>
              <Label htmlFor="f-title">Título</Label>
              <AutoTextarea id="f-title" rows={2} value={r.title} onChange={onTitle} placeholder="Ej. Claude Code desde cero" />
              <Hint>Presiona Enter para hacer un salto de línea.</Hint>
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14 }}>
              <div>
                <Label htmlFor="f-dur">Tiempo aproximado</Label>
                <AutoTextarea single id="f-dur" value={r.duration} onChange={onStr('duration')} placeholder="Ej. 45 minutos" />
              </div>
              <div>
                <Label htmlFor="f-level">Nivel</Label>
                <AutoTextarea single id="f-level" value={r.level} onChange={onStr('level')} placeholder="Ej. Nivel: Principiante" />
              </div>
            </div>
            <div>
              <Label htmlFor="f-desc">Descripción breve</Label>
              <AutoTextarea id="f-desc" rows={2} value={r.description} onChange={onStr('description')} placeholder="Qué aprenderá la persona con esta guía" />
            </div>
            <div>
              <Label htmlFor="f-slug">Enlace del recurso</Label>
              <div
                style={{
                  display: 'flex',
                  alignItems: 'stretch',
                  border: uniq.slugOwner || uniq.slugReserved || slugEmpty ? '1px solid #D92D20' : '1px solid #E2E2E6',
                  borderRadius: 12,
                  overflow: 'hidden',
                  background: '#FFFFFF',
                }}
              >
                <span className="mono" style={{ display: 'flex', alignItems: 'center', padding: '0 12px', background: '#F7F7F8', borderRight: '1px solid #ECECEF', fontSize: 13, color: '#5C5C64', whiteSpace: 'nowrap', maxWidth: '55%', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                  {displayPrefix}
                </span>
                <input
                  id="f-slug"
                  className="inp mono"
                  value={r.slug}
                  onChange={onSlug}
                  onBlur={() => set('slug', cleanSlug(r.slug))}
                  spellCheck={false}
                  autoComplete="off"
                  aria-invalid={!!uniq.slugOwner || slugEmpty || uniq.slugReserved}
                  aria-describedby="slug-msg"
                  placeholder="mi-recurso"
                  style={{ border: 0, borderRadius: 0, fontSize: 14, boxShadow: 'none' }}
                />
              </div>
              <div id="slug-msg" aria-live="polite">
                {slugEmpty ? (
                  <Hint error>Escribe un enlace para tu recurso.</Hint>
                ) : uniq.slugOwner || uniq.slugReserved ? (
                  <div className="hint" style={{ color: '#B42318', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <I.warn size={15} />
                    <span>{uniq.slugOwner ? `Este enlace ya lo usa «${plainTitle(uniq.slugOwner.title)}».` : 'Este enlace está reservado por la app.'}</span>
                    <button
                      type="button"
                      onClick={() => {
                        set('slug', uniq.slugSuggestion);
                        setSaveErr(null);
                      }}
                      style={{ border: 0, background: 'transparent', padding: 0, font: 'inherit', fontWeight: 700, color: '#0B0B0C', textDecoration: 'underline', cursor: 'pointer' }}
                    >
                      Usar {uniq.slugSuggestion}
                    </button>
                  </div>
                ) : (
                  <p style={{ marginTop: 8 }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7, height: 28, padding: '0 11px 0 5px', borderRadius: 999, background: '#ECFDF3', border: '1px solid #ABEFC6', color: '#067647', fontSize: 13, fontWeight: 700 }}>
                      <span style={{ width: 18, height: 18, borderRadius: '50%', background: '#17B26A', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                        <I.check size={11} sw={3.2} />
                      </span>
                      Enlace disponible
                    </span>
                  </p>
                )}
              </div>
            </div>
          </Section>

          <p style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: '.07em', color: '#5C5C64', padding: '10px 4px 0' }}>CONTENIDO DE LA GUÍA · ACTIVA SOLO LO QUE NECESITES</p>
          <p style={{ fontSize: 13, color: '#5C5C64', padding: '0 4px 2px', marginTop: -6, display: 'flex', alignItems: 'center', gap: 6 }}>
            <I.grip size={15} />
            Arrastra cada sección desde este ícono para cambiar su orden en la guía.
          </p>

          <div ref={listRef} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
            {r.sectionOrder.map((k) => (
              <div
                key={k}
                data-sec={k}
                style={dragKey === k ? { position: 'relative', zIndex: 5, borderRadius: 20, boxShadow: '0 18px 44px rgba(11,11,12,.16)' } : undefined}
              >
                {content[k]}
              </div>
            ))}
          </div>


          {/* ——— Botón de la barra superior ——— */}
          <section className="card" style={{ borderRadius: 20, padding: 22, display: 'flex', flexDirection: 'column', gap: 14 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <div style={{ flex: 1 }}>
                <h2 style={{ fontSize: 16.5, fontWeight: 800 }}>Botón de la barra superior</h2>
                <p style={{ fontSize: 13.5, color: '#5C5C64', marginTop: 2 }}>Aparece a la derecha del logo solo cuando la persona ya bajó por la guía.</p>
              </div>
              <Switch on={t.joinBtn} label="Mostrar botón de la barra superior" onToggle={() => toggle('joinBtn')} />
            </div>
            {t.joinBtn && (
              <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 1fr) minmax(0, 2fr)', gap: 14 }}>
                <div>
                  <Label htmlFor="f-joinText">Texto del botón</Label>
                  <input id="f-joinText" className="inp" value={r.joinText} onChange={onStr('joinText')} placeholder="Ej. Unirme" />
                </div>
                <div>
                  <Label htmlFor="f-joinUrl">Enlace</Label>
                  <input id="f-joinUrl" className={r.joinUrl && !safeHref(r.joinUrl) ? 'inp err' : 'inp'} value={r.joinUrl} onChange={onStr('joinUrl')} placeholder="https://…" inputMode="url" />
                </div>
              </div>
            )}
          </section>

          {/* ——— Firma ——— */}
          <section className="card" style={{ borderRadius: 20, padding: 22, display: 'flex', flexDirection: 'column', gap: 4 }}>
            <div>
              <Label htmlFor="f-footText">Firma al final de la guía</Label>
              <AutoTextarea single id="f-footText" value={r.footerText} onChange={onStr('footerText')} placeholder="Ej. Monetize | Steven Aristizábal" />
              <Hint>Texto pequeño al final de la guía, debajo del logo. Déjalo vacío para ocultarlo.</Hint>
            </div>
          </section>

          {/* ——— Publicar y compartir ——— */}
          <section className="card" style={{ borderRadius: 20, padding: 22, display: 'flex', flexDirection: 'column', gap: 14, marginTop: 6 }}>
            <div>
              <h2 style={{ fontSize: 16.5, fontWeight: 800 }}>Publicar y compartir</h2>
              <p style={{ fontSize: 13.5, color: '#5C5C64', marginTop: 2 }}>Guarda tu recurso y copia el enlace para pegarlo en ManyChat.</p>
            </div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 4, height: 48, padding: '0 4px 0 14px', border: '1px solid #E2E2E6', borderRadius: 13, background: '#FFFFFF' }}>
              <span style={{ color: '#5C5C64' }}>
                <I.link size={17} />
              </span>
              <span className="mono" style={{ flex: 1, minWidth: 0, fontSize: 13.5, padding: '0 8px', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {displayUrl}
              </span>
              {linkCopied ? (
                <button type="button" className="btn btn-ok btn-sm" onClick={copyLink} style={{ height: 38, borderRadius: 10 }} aria-live="polite">
                  <I.check size={16} />
                  Copiado
                </button>
              ) : (
                <button type="button" className="btn btn-s btn-sm" onClick={copyLink} style={{ height: 38, borderRadius: 10 }}>
                  <I.copy size={16} />
                  Copiar enlace
                </button>
              )}
            </div>
            {id && dirty && <p className="hint" style={{ margin: 0 }}>Tienes cambios sin guardar. El enlace mostrará la versión anterior hasta que guardes.</p>}
            {saveErr && (
              <p role="alert" style={{ fontSize: 13.5, color: '#B42318', display: 'flex', alignItems: 'center', gap: 6 }}>
                <I.warn size={16} />
                {saveErr}
              </p>
            )}
            {isSaved ? (
              <button type="button" className="btn btn-ok" style={{ height: 52, fontSize: 15.5, borderRadius: 13, width: '100%' }} aria-disabled="true">
                <I.check size={18} />
                Guardado
              </button>
            ) : (
              <button type="button" className={`btn btn-p${saving ? ' busy' : ''}`} onClick={save} style={{ height: 52, fontSize: 15.5, borderRadius: 13, width: '100%' }} aria-busy={saving}>
                {saving && <span className="spin spin-sm" style={{ borderColor: 'rgba(255,255,255,.35)', borderTopColor: '#fff' }} />}
                {saving ? 'Guardando…' : 'Guardar recurso'}
              </button>
            )}
            <p style={{ fontSize: 12.5, color: '#8B8B93', textAlign: 'center' }}>
              Atajo: <span className="kbd">Ctrl</span> + <span className="kbd">S</span>
            </p>
          </section>
        </div>

        <Preview r={r} />
      </div>

      {toast && (
        <div role="status" className={`toast fade${toast.err ? ' err' : ''}`}>
          {toast.msg}
        </div>
      )}
    </main>
  );
}

const NETWORK_ERROR = 'No pudimos conectar con el servidor. Revisa tu internet e inténtalo de nuevo; tus cambios siguen aquí.';

/* ——— Borrador local (localStorage) ——— */
// La guía nueva usa una clave con versión: los borradores guardados antes de
// que los interruptores empezaran apagados se ignoran.
const draftKey = (id: string | null) => (id ? `mr:draft:${id}` : 'mr:draft:new:v2');
function writeDraft(id: string | null, json: string) {
  try {
    localStorage.setItem(draftKey(id), json);
  } catch {}
}
function readDraft(id: string | null) {
  try {
    return localStorage.getItem(draftKey(id));
  } catch {
    return null;
  }
}
function clearDraft(id: string | null) {
  try {
    localStorage.removeItem(draftKey(id));
  } catch {}
}
