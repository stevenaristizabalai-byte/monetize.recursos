'use client';

import { Fragment, useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { I } from '../icons';
import { DefaultThumb, PlayBadge } from './Thumb';
import { copyText } from '@/lib/clipboard';
import { PLATFORM_NAME, normalizeSectionOrder, safeHref, videoEmbedUrl, videoPlatform, youtubeInfo, type ResourceInput, type SectionId } from '@/lib/resource';
import { YouTubePlayer } from './YouTubePlayer';

/* ───────────────────────── Progreso del visitante ───────────────────────── */

type Progress = { done: Record<string, boolean>; checked: Record<string, boolean> };

/** Progreso de módulos y checklist. Con `storageKey` se guarda en localStorage. */
export function useGuideProgress(storageKey?: string) {
  const [p, setP] = useState<Progress>({ done: {}, checked: {} });
  const loaded = useRef(!storageKey);

  useEffect(() => {
    if (!storageKey) return;
    try {
      const raw = localStorage.getItem(storageKey);
      if (raw) {
        const v = JSON.parse(raw) as Partial<Progress>;
        setP({ done: v.done ?? {}, checked: v.checked ?? {} });
      }
    } catch {
      // modo privado o JSON dañado: empezamos de cero
    }
    loaded.current = true;
  }, [storageKey]);

  useEffect(() => {
    if (!storageKey || !loaded.current) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(p));
    } catch {
      // sin almacenamiento disponible
    }
  }, [p, storageKey]);

  const toggleDone = useCallback((id: string) => setP((s) => ({ ...s, done: { ...s.done, [id]: !s.done[id] } })), []);
  const toggleChecked = useCallback(
    (id: string) => setP((s) => ({ ...s, checked: { ...s.checked, [id]: !s.checked[id] } })),
    [],
  );
  return { ...p, toggleDone, toggleChecked };
}

/* ───────────────────────── Header de cristal ───────────────────────── */

/** Estado del header: flota al bajar 24px, se oculta al bajar y reaparece al subir. */
export function useHeaderScroll() {
  const [s, setS] = useState({ float: false, hidden: false });
  const last = useRef(0);
  const onScroll = useCallback((t: number) => {
    const d = t - last.current;
    last.current = t;
    setS((prev) => {
      const float = t > 24;
      let hidden = prev.hidden;
      if (t < 40) hidden = false;
      else if (d > 4) hidden = true;
      else if (d < -4) hidden = false;
      return float === prev.float && hidden === prev.hidden ? prev : { float, hidden };
    });
  }, []);
  return { ...s, onScroll };
}

const EASE = 'cubic-bezier(.2,.7,.2,1)';

export function GuideHeader({
  float,
  hidden,
  r,
  preview = false,
}: {
  float: boolean;
  hidden: boolean;
  r: Pick<ResourceInput, 'joinText' | 'joinUrl' | 'toggles'>;
  preview?: boolean;
}) {
  const joinHref = safeHref(r.joinUrl);
  // En la página pública solo se muestra si tiene un enlace válido.
  const showJoin = r.toggles.joinBtn && float && !!r.joinText.trim() && (preview || !!joinHref);
  const gap = float ? '10px' : '0px';
  return (
    <div
      style={{
        height: float ? 58 : 74,
        padding: `0 ${float ? 14 : 18}px`,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        gap: 10,
        position: 'absolute',
        top: gap,
        left: gap,
        right: gap,
        zIndex: 3,
        borderRadius: float ? 18 : 0,
        border: float ? '1px solid rgba(11,11,12,.08)' : '1px solid transparent',
        boxShadow: float ? '0 10px 30px rgba(11,11,12,.12)' : 'inset 0 -1px 0 rgba(11,11,12,.06)',
        background: 'rgba(255,255,255,.84)',
        WebkitBackdropFilter: 'saturate(160%) blur(16px)',
        backdropFilter: 'saturate(160%) blur(16px)',
        transform: `translateY(${hidden ? 'calc(-100% - 16px)' : '0px'})`,
        opacity: hidden ? 0 : 1,
        pointerEvents: 'auto',
        transition: `transform .35s ${EASE}, opacity .3s ease, top .35s ${EASE}, left .35s ${EASE}, right .35s ${EASE}, height .35s ${EASE}, border-radius .35s, box-shadow .35s, padding .35s`,
      }}
    >
      <img src="/brand/logo-recursos.png" alt="Recursos Monetize" style={{ height: 17, width: 'auto', display: 'block' }} />
      {showJoin && (
        <a
          href={joinHref ?? '#'}
          target="_blank"
          rel="noopener noreferrer"
          className="joinbtn fade"
          onClick={joinHref ? undefined : (e) => e.preventDefault()}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            height: 32,
            padding: '0 14px',
            borderRadius: 10,
            border: '1.5px solid #0B0B0C',
            background: '#0B0B0C',
            color: '#FFFFFF',
            fontSize: 13,
            fontWeight: 700,
            textDecoration: 'none',
            whiteSpace: 'nowrap',
          }}
        >
          {r.joinText}
        </a>
      )}
    </div>
  );
}

/* ───────────────────────── Cuerpo de la guía ───────────────────────── */

const pre: CSSProperties = { whiteSpace: 'pre-line' };

/** Enlace externo seguro; si la URL no es válida se pinta sin enlace. */
function MaybeLink({ href, label, style, children }: { href?: string; label: string; style: CSSProperties; children: ReactNode }) {
  return href ? (
    <a href={href} target="_blank" rel="noopener noreferrer" aria-label={label} style={style}>
      {children}
    </a>
  ) : (
    <div style={style}>{children}</div>
  );
}

/** Reproductor insertado (YouTube, Vimeo o Loom) que ocupa todo su contenedor. */
function VideoFrame({ src }: { src: string }) {
  return (
    <iframe
      src={src}
      title="Video"
      allow="autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write"
      allowFullScreen
      referrerPolicy="strict-origin-when-cross-origin"
      style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0, display: 'block', background: '#000' }}
    />
  );
}

const playBtnReset: CSSProperties = { border: 0, padding: 0, margin: 0, width: '100%', background: 'transparent', cursor: 'pointer', font: 'inherit', textAlign: 'inherit' };

/**
 * Video opcional dentro de un módulo. No empieza solo: muestra una imagen (la subida o,
 * en YouTube, la del video) con el botón de reproducir si está activado y, al tocarla,
 * se reproduce ahí mismo (YouTube, Vimeo o Loom).
 * Si el enlace es de otra página, la imagen abre el enlace en otra pestaña.
 */
function ModuleVideo({ url, thumb, playBtn }: { url?: string; thumb?: string | null; playBtn: boolean }) {
  const href = safeHref(url);
  const embed = videoEmbedUrl(url);
  const yt = youtubeInfo(url);
  const plat = videoPlatform(url);
  const [playing, setPlaying] = useState(false);
  useEffect(() => setPlaying(false), [embed]);
  const box: CSSProperties = { position: 'relative', display: 'block', aspectRatio: '16 / 9', borderRadius: 14, overflow: 'hidden', background: '#000' };
  if (embed && playing) {
    return yt ? (
      <YouTubePlayer videoId={yt.id} start={yt.start} radius={14} />
    ) : (
      <div style={box}>
        <VideoFrame src={embed} />
      </div>
    );
  }
  const inner = (
    <>
      {thumb || yt ? (
        <img src={thumb || `https://i.ytimg.com/vi/${yt!.id}/hqdefault.jpg`} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
      ) : (
        <DefaultThumb />
      )}
      {playBtn && (
        <span style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }}>
          <PlayBadge size={52} icon={24} shadow />
        </span>
      )}
    </>
  );
  return (
    <div>
      {!href ? (
        <div style={box}>{inner}</div>
      ) : embed ? (
        <button type="button" onClick={() => setPlaying(true)} aria-label="Reproducir el video del módulo" className="vplay" style={{ ...playBtnReset, ...box }}>
          {inner}
        </button>
      ) : (
        <a href={href} target="_blank" rel="noopener noreferrer" aria-label="Ver el video del módulo" style={box}>
          {inner}
        </a>
      )}
      {href && !embed && (
        <p style={{ fontSize: 12.5, color: '#5C5C64', marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
          <I.external size={14} />
          {plat ? `Se abre en ${PLATFORM_NAME[plat]}` : 'Se abre en otra pestaña'}
        </p>
      )}
    </div>
  );
}

type BodyProps = {
  r: ResourceInput;
  progress: ReturnType<typeof useGuideProgress>;
  /** En la vista previa se muestran textos de ejemplo para elementos vacíos. */
  preview?: boolean;
};

export function GuideBody({ r, progress, preview = false }: BodyProps) {
  const t = r.toggles;
  const [openMod, setOpenMod] = useState<string | null>(null);
  const [openItems, setOpenItems] = useState<Record<string, boolean>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const copyTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(copyTimer.current), []);

  const copy = async (id: string, body: string) => {
    await copyText(body);
    setCopied(id);
    clearTimeout(copyTimer.current);
    copyTimer.current = setTimeout(() => setCopied(null), 1800);
  };

  const keep = <T,>(list: T[], has: (x: T) => boolean) => (preview ? list : list.filter(has));
  const learn = keep(r.learn, (x) => !!x.text.trim());
  const items = keep(r.checklist, (x) => !!x.text.trim());
  const modules = r.modules; // un módulo vacío sigue contando para el progreso

  const plat = videoPlatform(r.videoUrl);
  const vHref = safeHref(r.videoUrl);
  const ctaVidHref = safeHref(r.ctaVideoUrl);
  // Si la plataforma lo permite, el video se reproduce dentro de la guía sin salir de ella.
  const vEmbed = videoEmbedUrl(r.videoUrl);
  const ctaEmbed = videoEmbedUrl(r.ctaVideoUrl);
  // YouTube usa un reproductor con controles propios; Vimeo y Loom, el suyo.
  const vYt = youtubeInfo(r.videoUrl);
  const thumb = r.videoThumb;
  const ctaYt = youtubeInfo(r.ctaVideoUrl);
  const [playing, setPlaying] = useState<'main' | 'cta' | null>(null);
  useEffect(() => setPlaying(null), [vEmbed, ctaEmbed]);
  const waHref = safeHref(r.waUrl);
  const comHref = safeHref(r.communityUrl);

  const nDone = modules.filter((m) => progress.done[m.id]).length;
  const pct = modules.length ? Math.round((nDone * 100) / modules.length) : 0;
  const hasCon = t.con && !!(r.conTitle || r.conText);
  const hasFix = t.fix && !!(r.fixTitle || r.fixText);
  const ctaMode = r.ctaImage === null ? 'mascot' : r.ctaImage ? 'custom' : 'none';

  // Estructura: en el celular todo va en una columna (mismo orden que el DOM).
  // En escritorio (solo página pública, ver .pub en globals.css) se reparte en dos columnas.
  // Orden elegido en el editor. "Información" (título, descripción, tiempo y nivel) va siempre arriba;
  // si el video es lo primero, se mantiene pegado al título, antes de la descripción.
  const order = normalizeSectionOrder(r.sectionOrder);
  const videoFirst = order[0] === 'video';
  const isSide = (k: SectionId) => k === 'learn' || k === 'checklist';
  // En el celular todo va en una columna y el orden lo da la propiedad CSS `order`.
  const ord = (k: SectionId) => (k === 'video' && videoFirst ? 1 : 3 + order.indexOf(k));

  // "Botones" justo debajo del "Cierre" (y ambos activos): van dentro de la misma tarjeta, como antes.
  const joined = t.whatsapp && t.buttons && order[order.indexOf('whatsapp') + 1] === 'buttons';
  const hasButtons = !!r.ctaKicker || (t.waBtn && (!!waHref || preview)) || (t.community && (!!comHref || preview));
  const buttonsInner = (
    <>
              {!!r.ctaKicker && <p style={{ fontSize: 14.5, fontWeight: 800, lineHeight: 1.4 }}>{r.ctaKicker}</p>}
              {t.waBtn && (waHref || preview) && (
                <a
                  href={waHref ?? '#'}
                  onClick={waHref ? undefined : (e) => e.preventDefault()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-p"
                  style={{ width: '100%', height: 54, fontSize: 15, borderRadius: 14, justifyContent: 'center', gap: 10, marginTop: 4 }}
                >
                  <I.whatsapp size={22} sw={1.8} />
                  {r.waText}
                </a>
              )}
              {t.community && (comHref || preview) && (
                <a
                  href={comHref ?? '#'}
                  onClick={comHref ? undefined : (e) => e.preventDefault()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-p"
                  style={{ width: '100%', height: 54, fontSize: 15, borderRadius: 14, justifyContent: 'center', gap: 10 }}
                >
                  <I.users size={21} />
                  {r.communityText}
                </a>
              )}
    </>
  );

  const blocks: Record<SectionId, ReactNode> = {
    video: t.video && (
        <div className="gb-video" style={{ padding: '14px 14px 0', order: ord('video') }}>
          {vYt ? (
            // YouTube: solo el video (sin imagen). Empieza solo y en silencio; el botón Play lo reinicia con sonido.
            <YouTubePlayer
              videoId={vYt.id}
              start={vYt.start}
              autoMuted
              // Mientras YouTube carga se ve el primer cuadro del video (su miniatura), no un recuadro negro.
              poster={<img src={`https://i.ytimg.com/vi/${vYt.id}/hqdefault.jpg`} alt="" style={{ width: '100%', height: '100%', objectFit: 'cover', display: 'block' }} />}
            />
          ) : vEmbed && playing === 'main' ? (
            <div style={{ position: 'relative', aspectRatio: '16 / 9', borderRadius: 16, overflow: 'hidden', background: '#000' }}>
              <VideoFrame src={vEmbed} />
            </div>
          ) : (
            (() => {
              const box: CSSProperties = { position: 'relative', display: 'block', aspectRatio: '16 / 9', borderRadius: 16, overflow: 'hidden' };
              const inner = (
                <>
                  {thumb ? (
                    <img src={thumb} alt="" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover' }} />
                  ) : (
                    <DefaultThumb />
                  )}
                  {t.playBtn && (
                    <span style={{ position: 'absolute', left: '50%', top: '50%', transform: 'translate(-50%, -50%)' }}>
                      <PlayBadge />
                    </span>
                  )}
                </>
              );
              return vEmbed ? (
                <button type="button" onClick={() => setPlaying('main')} aria-label="Reproducir el video" className="vplay" style={{ ...playBtnReset, ...box }}>
                  {inner}
                </button>
              ) : (
                <MaybeLink href={vHref} label="Ver el video" style={box}>
                  {inner}
                </MaybeLink>
              );
            })()
          )}
          {plat && !vEmbed && (
            <p style={{ fontSize: 12.5, color: '#5C5C64', marginTop: 8, display: 'flex', alignItems: 'center', gap: 6 }}>
              <I.external size={14} />
              Se abre en {PLATFORM_NAME[plat]}
            </p>
          )}
        </div>
    ),
    learn: t.learn && (learn.length > 0 || preview) && (
        <div style={{ padding: '22px 14px 0', order: ord('learn') }}>
          <div style={{ border: '1px solid #ECECEF', borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {!!r.learnTitle && <h2 style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em' }}>{r.learnTitle}</h2>}
            <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 10 }}>
              {learn.map((it) => (
                <li key={it.id} style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                  <span aria-hidden="true" style={{ height: 22, display: 'flex', alignItems: 'center', flex: 'none' }}>
                    <span style={{ width: 7, height: 7, borderRadius: '50%', background: '#0B0B0C', display: 'block' }} />
                  </span>
                  <span style={{ fontSize: 14.5, lineHeight: '22px', fontWeight: 600, ...pre }}>{it.text || 'Punto sin texto'}</span>
                </li>
              ))}
            </ul>
          </div>
        </div>
    ),
    checklist: t.checklist && (items.length > 0 || preview) && (
        <div style={{ padding: '22px 14px 0', order: ord('checklist') }}>
          <div style={{ border: '1px solid #ECECEF', borderRadius: 18, padding: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
            {!!r.checklistTitle && <h2 style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em' }}>{r.checklistTitle}</h2>}
            {items.map((it) => {
              const on = !!progress.checked[it.id];
              const hasDetail = !!it.detail.trim();
              const open = hasDetail && !!openItems[it.id];
              const label = it.text || 'Paso sin texto';
              const txt: CSSProperties = {
                flex: 1,
                fontSize: 14.5,
                fontWeight: 800,
                lineHeight: '26px',
                textDecoration: on ? 'line-through' : 'none',
              };
              return (
                <div key={it.id} style={{ borderTop: '1px solid #F2F2F4', paddingTop: 10 }}>
                  <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
                    <button
                      type="button"
                      onClick={() => progress.toggleChecked(it.id)}
                      role="checkbox"
                      aria-checked={on}
                      aria-label={`Marcar ${label}`}
                      className={on ? 'cbx on' : 'cbx'}
                      style={{ marginTop: 1 }}
                    >
                      {on && <I.check size={15} sw={3} />}
                    </button>
                    {hasDetail ? (
                      <button
                        type="button"
                        onClick={() => setOpenItems((o) => ({ ...o, [it.id]: !o[it.id] }))}
                        aria-expanded={open}
                        style={{
                          flex: 1,
                          minWidth: 0,
                          display: 'flex',
                          alignItems: 'flex-start',
                          gap: 8,
                          border: 0,
                          background: 'transparent',
                          padding: 0,
                          textAlign: 'left',
                          cursor: 'pointer',
                          color: '#0B0B0C',
                          font: 'inherit',
                          minHeight: 26,
                        }}
                      >
                        <span style={txt}>{label}</span>
                        <span style={{ height: 26, display: 'flex', alignItems: 'center', color: '#5C5C64' }}>
                          {open ? <I.chevUp size={17} /> : <I.chevDown size={17} />}
                        </span>
                      </button>
                    ) : (
                      <span style={txt}>{label}</span>
                    )}
                  </div>
                  {open && (
                    <p className="fade" style={{ fontSize: 13.5, lineHeight: 1.55, color: '#4F4F57', padding: '6px 0 2px 36px', ...pre }}>
                      {it.detail}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
    ),
    modules: t.modules && (
        <div style={{ padding: '24px 14px 0', display: 'flex', flexDirection: 'column', gap: 10, order: ord('modules') }}>
          {modules.length > 0 && (
            <div style={{ padding: '0 4px', display: 'flex', flexDirection: 'column', gap: 8 }}>
              <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between' }}>
                <h2 style={{ fontSize: 18, fontWeight: 800, letterSpacing: '-0.02em' }}>Guía paso a paso</h2>
                <p style={{ fontSize: 12.5, fontWeight: 700, color: '#3A3A40' }}>{pct}%</p>
              </div>
              <div
                role="progressbar"
                aria-valuenow={pct}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label={`${nDone} de ${modules.length} módulos completados`}
                style={{ height: 12, borderRadius: 6, background: '#EDEDF0', overflow: 'hidden' }}
              >
                <div style={{ height: '100%', width: `${pct}%`, background: '#0B0B0C', borderRadius: 6, transition: 'width .3s' }} />
              </div>
            </div>
          )}

          {modules.map((m, i) => {
            const n = i + 1;
            const done = !!progress.done[m.id];
            const open = openMod === m.id;
            return (
              <div key={m.id} style={{ border: `1px solid ${done ? '#0B0B0C' : '#ECECEF'}`, borderRadius: 16, background: '#FFFFFF', overflow: 'hidden' }}>
                <button
                  type="button"
                  onClick={() => setOpenMod(open ? null : m.id)}
                  aria-expanded={open}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 12,
                    width: '100%',
                    minHeight: 64,
                    padding: '12px 14px',
                    border: 0,
                    background: 'transparent',
                    textAlign: 'left',
                    cursor: 'pointer',
                    color: '#0B0B0C',
                    font: 'inherit',
                  }}
                >
                  {done ? (
                    <span style={{ width: 28, height: 28, borderRadius: '50%', background: '#0B0B0C', color: '#FFFFFF', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none' }}>
                      <I.check size={15} sw={3} />
                    </span>
                  ) : (
                    <span style={{ width: 28, height: 28, borderRadius: '50%', border: '1.5px solid #D0D0D6', display: 'flex', alignItems: 'center', justifyContent: 'center', flex: 'none', fontSize: 12, fontWeight: 800, color: '#3A3A40' }}>
                      {n}
                    </span>
                  )}
                  <span style={{ flex: 1, minWidth: 0 }}>
                    <span style={{ display: 'block', fontSize: 11.5, fontWeight: 700, letterSpacing: '.05em', color: '#5C5C64' }}>MÓDULO {n}</span>
                    <span style={{ display: 'block', fontSize: 15, fontWeight: 800, letterSpacing: '-0.01em', marginTop: 2, ...pre }}>
                      {m.title || 'Módulo sin título'}
                    </span>
                  </span>
                  {open ? <I.chevUp size={19} /> : <I.chevDown size={19} />}
                </button>

                {open && (
                  <div className="fade" style={{ padding: '0 14px 14px', display: 'flex', flexDirection: 'column', gap: 12 }}>
                    {!!(m.videoUrl?.trim() || m.videoThumb) && <ModuleVideo url={m.videoUrl} thumb={m.videoThumb} playBtn={!!m.playBtn} />}
                    {!!m.body && <p style={{ fontSize: 14, lineHeight: 1.6, color: '#3A3A40', ...pre }}>{m.body}</p>}
                    {m.prompts.map((p, pi) => (
                      <div key={p.id} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                        {pi > 0 && !!p.intro && <p style={{ fontSize: 14, lineHeight: 1.6, color: '#3A3A40', ...pre }}>{p.intro}</p>}
                        <div style={{ border: '1px solid #ECECEF', borderRadius: 14, padding: 12, display: 'flex', flexDirection: 'column', gap: 10, background: '#FCFCFC' }}>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                            <span className="ibox" style={{ width: 30, height: 30, borderRadius: 8 }}>
                              <I.code size={16} />
                            </span>
                            <p style={{ fontSize: 14, fontWeight: 800 }}>{p.title || 'Prompt sin título'}</p>
                          </div>
                          <div
                            className="pbox pdark mono"
                            tabIndex={0}
                            aria-label="Texto del prompt, desliza para leerlo completo"
                            style={{
                              fontSize: 12,
                              lineHeight: 1.6,
                              color: '#E7E9EA',
                              background: '#16181C',
                              border: '1px solid #16181C',
                              borderRadius: 11,
                              padding: '11px 12px',
                              maxHeight: 118,
                              overflowY: 'auto',
                              whiteSpace: 'pre-wrap',
                            }}
                          >
                            {p.body}
                          </div>
                          {copied === p.id ? (
                            <button
                              type="button"
                              className="btn"
                              style={{ height: 42, fontSize: 13.5, width: '100%', background: '#DCFAE6', color: '#067647', borderColor: '#75E0A7' }}
                              onClick={() => copy(p.id, p.body)}
                              aria-live="polite"
                            >
                              <I.check size={16} />
                              ¡Copiado!
                            </button>
                          ) : (
                            <button type="button" className="btn btn-s" style={{ height: 42, fontSize: 13.5, width: '100%' }} onClick={() => copy(p.id, p.body)}>
                              <I.copy size={16} sw={2} />
                              Copiar prompt
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                    {!!(m.tipTitle || m.tipText) && (
                      <div style={{ display: 'flex', gap: 12, background: '#F5F5F6', border: '1px solid #ECECEF', borderRadius: 14, padding: '13px 14px' }}>
                        <span style={{ height: 20, display: 'flex', alignItems: 'center', color: '#0B0B0C' }}>
                          <I.info size={18} />
                        </span>
                        <div style={{ flex: 1, minWidth: 0 }}>
                          {!!m.tipTitle && <p style={{ fontSize: 14, fontWeight: 800, lineHeight: '20px' }}>{m.tipTitle}</p>}
                          {!!m.tipText && <p style={{ fontSize: 13.5, lineHeight: 1.55, color: '#3A3A40', marginTop: 2, ...pre }}>{m.tipText}</p>}
                        </div>
                      </div>
                    )}
                    {done ? (
                      <button type="button" className="btn btn-s" style={{ height: 48, fontSize: 14.5, width: '100%', borderColor: '#0B0B0C' }} onClick={() => progress.toggleDone(m.id)} aria-pressed="true">
                        <I.check size={18} />
                        Completado
                      </button>
                    ) : (
                      <button type="button" className="btn btn-p" style={{ height: 48, fontSize: 14.5, width: '100%' }}
                        onClick={() => {
                          progress.toggleDone(m.id);
                          setOpenMod(null);
                        }}
                      >
                        <I.check size={18} />
                        Marcar como completado
                      </button>
                    )}
                  </div>
                )}
              </div>
            );
          })}

          {hasCon && (
            <div style={{ background: '#0B0B0C', color: '#FFFFFF', borderRadius: 16, padding: '18px 16px', display: 'flex', flexDirection: 'column', gap: 6, marginTop: 4 }}>
              {!!r.conTitle && <p style={{ fontSize: 17, fontWeight: 800, letterSpacing: '-0.02em', lineHeight: 1.25 }}>{r.conTitle}</p>}
              {!!r.conText && <p style={{ fontSize: 14, lineHeight: 1.55, color: '#D6D6DB', ...pre }}>{r.conText}</p>}
            </div>
          )}
          {hasFix && (
            <div style={{ display: 'flex', gap: 12, border: '1px solid #ECECEF', borderRadius: 16, padding: '14px 16px' }}>
              <span style={{ height: 21, display: 'flex', alignItems: 'center' }}>
                <I.help size={18} />
              </span>
              <div style={{ flex: 1, minWidth: 0 }}>
                {!!r.fixTitle && <p style={{ fontSize: 15, fontWeight: 800, lineHeight: '21px' }}>{r.fixTitle}</p>}
                {!!r.fixText && <p style={{ fontSize: 13.5, lineHeight: 1.55, color: '#3A3A40', marginTop: 3, ...pre }}>{r.fixText}</p>}
              </div>
            </div>
          )}
        </div>
    ),
    whatsapp: t.whatsapp && (
        <div style={{ padding: '22px 14px 0', order: ord('whatsapp') }}>
          <div className="gb-ctacard" style={{ background: '#F4F4F4', borderRadius: 20, overflow: 'hidden' }}>
            {ctaEmbed && playing === 'cta' ? (
              <div className="gb-ctavid" style={{ position: 'relative', aspectRatio: '16 / 9', background: '#000' }}>
                {ctaYt ? <YouTubePlayer videoId={ctaYt.id} start={ctaYt.start} radius={0} /> : <VideoFrame src={ctaEmbed} />}
              </div>
            ) : ctaMode !== 'none' && (
              <div style={{ position: 'relative' }}>
                <img
                  src={ctaMode === 'mascot' ? '/brand/mascota.png' : r.ctaImage!}
                  alt=""
                  style={{ width: '100%', height: 150, objectFit: 'cover', objectPosition: ctaMode === 'mascot' ? 'center 20%' : 'center', display: 'block' }}
                />
                {ctaEmbed ? (
                  <button type="button" onClick={() => setPlaying('cta')} aria-label="Reproducir el video" className="vplay" style={{ ...playBtnReset, position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {t.ctaPlay && <PlayBadge size={52} icon={24} shadow />}
                  </button>
                ) : ctaVidHref ? (
                  <a href={ctaVidHref} target="_blank" rel="noopener noreferrer" aria-label="Ver el video" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    {t.ctaPlay && <PlayBadge size={52} icon={24} shadow />}
                  </a>
                ) : (
                  t.ctaPlay && (
                    <div style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', pointerEvents: 'none' }}>
                      <PlayBadge size={52} icon={24} shadow />
                    </div>
                  )
                )}
              </div>
            )}
            {(!!r.ctaTitle || !!r.ctaText || joined) && (
            <div
              style={{
                background: '#F9F9FA',
                padding: '18px 16px 16px',
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
                borderTop: ctaMode !== 'none' ? '1px solid #EFEFF1' : undefined,
              }}
            >
              {!!r.ctaTitle && <p style={{ fontSize: 21, fontWeight: 800, letterSpacing: '-0.03em', lineHeight: 1.15, ...pre }}>{r.ctaTitle}</p>}
              {!!r.ctaText && <p style={{ fontSize: 14, lineHeight: 1.55, color: '#4F4F57', ...pre }}>{r.ctaText}</p>}
              {joined && buttonsInner}
            </div>
            )}
          </div>
        </div>
    ),
    buttons: t.buttons && !joined && hasButtons && (
        <div style={{ padding: '22px 14px 0', order: ord('buttons') }}>
          <div style={{ background: '#F9F9FA', border: '1px solid #EFEFF1', borderRadius: 20, padding: '18px 16px 16px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            {buttonsInner}
          </div>
        </div>
    ),
  };

  const info = (
    <>
      {!!r.description && (
        <p style={{ order: 2, padding: '16px 18px 0', fontSize: 14.5, lineHeight: 1.55, color: '#4F4F57', ...pre }}>{r.description}</p>
      )}

      {!!(r.duration || r.level) && (
        <div
          style={{
            order: 2,
            padding: '12px 18px 0',
            display: 'flex',
            alignItems: 'center',
            gap: 14,
            flexWrap: 'wrap',
            fontSize: 13.5,
            fontWeight: 500,
            color: '#3A3A40',
          }}
        >
          {!!r.duration && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <I.clock size={18} />
              {r.duration}
            </span>
          )}
          {!!(r.duration && r.level) && <span aria-hidden="true" style={{ width: 1, height: 16, background: '#DCDCE0' }} />}
          {!!r.level && (
            <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
              <I.bars size={18} />
              {r.level}
            </span>
          )}
        </div>
      )}
    </>
  );

  return (
    <div className="gb">
      <div className="gb-title" style={{ padding: '22px 18px 4px', display: 'flex', flexDirection: 'column', gap: 10 }}>
        {!!r.eyebrow && (
          <p style={{ fontSize: 12, fontWeight: 500, letterSpacing: '.12em', textTransform: 'uppercase', color: '#000', ...pre }}>
            {r.eyebrow}
          </p>
        )}
        <h1 style={{ fontSize: 36, lineHeight: 1.02, fontWeight: 800, letterSpacing: '-0.04em', ...pre }}>
          {r.title || (preview ? 'Título de tu guía' : '')}
        </h1>
      </div>

      <div className="gb-m1">
      {videoFirst && blocks.video}
      {info}
      </div>

      <div className="gb-side">
      {order.filter(isSide).map((k) => <Fragment key={k}>{blocks[k]}</Fragment>)}
      </div>

      <div className="gb-m2">
      {order.filter((k) => !isSide(k) && !(k === 'video' && videoFirst)).map((k) => <Fragment key={k}>{blocks[k]}</Fragment>)}
      </div>

      <div className="gb-foot" style={{ order: 99, padding: '28px 18px 26px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, textAlign: 'center' }}>
        <img src="/brand/logo-simbolo.png" alt="Monetize" style={{ height: 16, width: 'auto', opacity: 0.9 }} />
        {!!r.footerText && <p style={{ fontSize: 12, fontWeight: 500, lineHeight: 1.45, color: '#5C5C64', maxWidth: 320 }}>{r.footerText}</p>}
      </div>
    </div>
  );
}
