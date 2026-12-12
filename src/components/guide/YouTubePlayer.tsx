'use client';

import { preconnect } from 'react-dom';
import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent, type ReactNode } from 'react';

/*
 * Reproductor de YouTube con controles propios (estilo Monetize).
 * Se ocultan los controles de YouTube (controls=0) y se dibujan encima:
 * reproducir/pausa, tiempo, barra de progreso y pantalla completa.
 * El volumen se maneja con los botones del teléfono, como en la app de YouTube.
 * Usa la API oficial "YouTube IFrame Player API".
 */

type YTPlayer = {
  playVideo(): void;
  pauseVideo(): void;
  seekTo(s: number, allowSeekAhead: boolean): void;
  getCurrentTime(): number;
  getDuration(): number;
  getPlayerState(): number;
  isMuted(): boolean;
  mute(): void;
  unMute(): void;
  setVolume(v: number): void;
  destroy(): void;
};
type YTNamespace = {
  Player: new (
    el: HTMLElement,
    opts: {
      videoId: string;
      host?: string;
      width?: string;
      height?: string;
      playerVars?: Record<string, string | number>;
      events?: { onReady?: (e: { target: YTPlayer }) => void; onStateChange?: (e: { data: number; target: YTPlayer }) => void };
    },
  ) => YTPlayer;
};
declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

const S = { ENDED: 0, PLAYING: 1, PAUSED: 2, BUFFERING: 3, CUED: 5 };

let apiPromise: Promise<YTNamespace> | null = null;
function loadApi(): Promise<YTNamespace> {
  if (window.YT?.Player) return Promise.resolve(window.YT);
  if (apiPromise) return apiPromise;
  apiPromise = new Promise((resolve, reject) => {
    const prev = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prev?.();
      if (window.YT) resolve(window.YT);
    };
    const s = document.createElement('script');
    s.src = 'https://www.youtube.com/iframe_api';
    s.async = true;
    s.onerror = () => {
      apiPromise = null;
      reject(new Error('No se pudo cargar YouTube'));
    };
    document.head.appendChild(s);
  });
  return apiPromise;
}

const fmt = (t: number) => {
  if (!isFinite(t) || t < 0) t = 0;
  const h = Math.floor(t / 3600);
  const m = Math.floor((t % 3600) / 60);
  const sec = Math.floor(t % 60);
  const mm = h ? String(m).padStart(2, '0') : String(m);
  return `${h ? `${h}:` : ''}${mm}:${String(sec).padStart(2, '0')}`;
};

type FsDoc = Document & { webkitFullscreenElement?: Element; webkitExitFullscreen?: () => void };
type FsEl = HTMLElement & { webkitRequestFullscreen?: () => void };

export function YouTubePlayer({
  videoId,
  start = 0,
  radius = 16,
  autoMuted = false,
  poster,
}: {
  videoId: string;
  start?: number;
  radius?: number;
  /**
   * Modo vista previa (como Skool): el video se reproduce solo, en silencio y en bucle,
   * con un botón "Play" encima. Al tocarlo vuelve al inicio, con sonido y con los controles.
   */
  autoMuted?: boolean;
  /** Imagen que se ve mientras el video carga. */
  poster?: ReactNode;
}) {
  const wrap = useRef<HTMLDivElement>(null);
  const mount = useRef<HTMLDivElement>(null);
  const player = useRef<YTPlayer | null>(null);
  const hideTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [state, setState] = useState<number>(-1);
  const [time, setTime] = useState(start);
  const [dur, setDur] = useState(0);
  const [muted, setMuted] = useState(autoMuted);
  const [started, setStarted] = useState(false);
  const [preview, setPreview] = useState(autoMuted);
  const previewRef = useRef(autoMuted);
  previewRef.current = preview;
  const startedRef = useRef(false);
  // YouTube dibuja su propio ícono de play/pausa en el centro durante ~1 s cada vez que cambia de estado.
  const [bezel, setBezel] = useState(false);
  const bezelTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const guardBezel = useCallback(() => {
    setBezel(true);
    clearTimeout(bezelTimer.current);
    bezelTimer.current = setTimeout(() => setBezel(false), 1100);
  }, []);
  useEffect(() => () => clearTimeout(bezelTimer.current), []);
  const resumes = useRef(0);
  const [showUi, setShowUi] = useState(true);
  const [fs, setFs] = useState(false); // pantalla completa real
  const [pseudoFs, setPseudoFs] = useState(false); // iPhone: ocupa la pantalla con CSS
  const [scrub, setScrub] = useState<number | null>(null);

  const playing = state === S.PLAYING || state === S.BUFFERING;

  // Abrir la conexión con YouTube cuanto antes para que el video arranque más rápido.
  preconnect('https://www.youtube.com');
  preconnect('https://www.youtube-nocookie.com');
  preconnect('https://i.ytimg.com');
  preconnect('https://www.google.com');

  // Crear el reproductor.
  useEffect(() => {
    let cancelled = false;
    loadApi()
      .then((YT) => {
        if (cancelled || !mount.current) return;
        const el = document.createElement('div');
        mount.current.appendChild(el);
        player.current = new YT.Player(el, {
          videoId,
          host: 'https://www.youtube-nocookie.com',
          width: '100%',
          height: '100%',
          playerVars: {
            autoplay: 1,
            controls: 0,
            playsinline: 1,
            rel: 0,
            modestbranding: 1,
            fs: 0,
            iv_load_policy: 3,
            mute: autoMuted ? 1 : 0,
            disablekb: 1,
            start: Math.floor(start),
            origin: window.location.origin,
          },
          events: {
            onReady: (e) => {
              if (cancelled) return;
              setReady(true);
              setDur(e.target.getDuration());
              if (autoMuted) e.target.mute();
              e.target.playVideo();
              if (autoMuted) return;
              // Si el navegador no deja empezar con sonido, empieza en silencio y se ofrece activarlo.
              setTimeout(() => {
                const p = player.current;
                if (!p || cancelled) return;
                if (p.getPlayerState() !== S.PLAYING && p.getPlayerState() !== S.BUFFERING) {
                  p.mute();
                  p.playVideo();
                }
                setMuted(p.isMuted());
              }, 1200);
            },
            onStateChange: (e) => {
              // En vista previa el video se repite en bucle.
              if (e.data === S.ENDED && previewRef.current) {
                guardBezel();
                e.target.seekTo(0, true);
                e.target.playVideo();
                return;
              }
              setState(e.data);
              if (e.data === S.PLAYING || e.data === S.PAUSED) guardBezel();
              if (e.data === S.PLAYING) {
                startedRef.current = true;
                setStarted(true);
              }
              // En vista previa nunca se queda en pausa (YouTube a veces la pausa sola, p. ej. al salir de pantalla).
              if (e.data === S.PAUSED && previewRef.current && startedRef.current && resumes.current < 5) {
                resumes.current += 1;
                e.target.playVideo();
              }
              setDur(e.target.getDuration());
              setMuted(e.target.isMuted());
            },
          },
        });
      })
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
      try {
        player.current?.destroy();
      } catch {}
      player.current = null;
      if (mount.current) mount.current.innerHTML = '';
    };
    // autoMuted solo se lee al crear el reproductor.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [videoId, start]);

  // Al volver a la pestaña, la vista previa sigue corriendo.
  useEffect(() => {
    if (!preview) return;
    const onVis = () => {
      if (document.visibilityState === 'visible' && startedRef.current) {
        resumes.current = 0;
        player.current?.playVideo();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [preview]);

  // Tiempo actual mientras se reproduce.
  useEffect(() => {
    if (!playing) return;
    const t = setInterval(() => {
      const p = player.current;
      if (p) setTime(p.getCurrentTime());
    }, 250);
    return () => clearInterval(t);
  }, [playing]);

  // Ocultar los controles tras unos segundos reproduciendo.
  const poke = useCallback(() => {
    setShowUi(true);
    clearTimeout(hideTimer.current);
    hideTimer.current = setTimeout(() => setShowUi(false), 2800);
  }, []);
  useEffect(() => {
    if (playing) poke();
    else {
      clearTimeout(hideTimer.current);
      setShowUi(true);
    }
    return () => clearTimeout(hideTimer.current);
  }, [playing, poke]);

  // Pantalla completa.
  useEffect(() => {
    const onFs = () => {
      const d = document as FsDoc;
      setFs(!!(d.fullscreenElement || d.webkitFullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFs);
    document.addEventListener('webkitfullscreenchange', onFs);
    return () => {
      document.removeEventListener('fullscreenchange', onFs);
      document.removeEventListener('webkitfullscreenchange', onFs);
    };
  }, []);
  useEffect(() => {
    if (!pseudoFs) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setPseudoFs(false);
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [pseudoFs]);

  const toggleFs = async () => {
    poke();
    const d = document as FsDoc;
    const el = wrap.current as FsEl | null;
    if (!el) return;
    if (fs) {
      if (d.exitFullscreen) await d.exitFullscreen().catch(() => {});
      else d.webkitExitFullscreen?.();
      return;
    }
    if (pseudoFs) return setPseudoFs(false);
    if (el.requestFullscreen) {
      try {
        await el.requestFullscreen();
        const o = screen.orientation as ScreenOrientation & { lock?: (o: string) => Promise<void> };
        await o?.lock?.('landscape').catch(() => {});
        return;
      } catch {}
    } else if (el.webkitRequestFullscreen) {
      el.webkitRequestFullscreen();
      return;
    }
    setPseudoFs(true); // iPhone: no permite pantalla completa en elementos que no son <video>
  };

  const togglePlay = () => {
    const p = player.current;
    if (!p) return;
    if (state === S.ENDED) {
      p.seekTo(0, true);
      p.playVideo();
    } else if (playing) p.pauseVideo();
    else p.playVideo();
    poke();
  };

  /** Botón "Play" de la vista previa: desde el principio, con sonido y controles. */
  const playForReal = () => {
    const p = player.current;
    if (!p) return;
    p.seekTo(start, true);
    p.unMute();
    p.setVolume(100);
    p.playVideo();
    setTime(start);
    setMuted(false);
    setPreview(false);
    poke();
  };

  const unmute = () => {
    const p = player.current;
    if (!p) return;
    p.unMute();
    p.setVolume(100);
    setMuted(false);
    poke();
  };

  // Barra de progreso (tocar o arrastrar).
  const track = useRef<HTMLDivElement>(null);
  const fracAt = (clientX: number) => {
    const r = track.current?.getBoundingClientRect();
    if (!r || !r.width) return 0;
    return Math.min(1, Math.max(0, (clientX - r.left) / r.width));
  };
  const onScrubStart = (e: RPointerEvent<HTMLDivElement>) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    setScrub(fracAt(e.clientX));
    poke();
  };
  const onScrubMove = (e: RPointerEvent<HTMLDivElement>) => {
    if (scrub === null) return;
    setScrub(fracAt(e.clientX));
    poke();
  };
  const onScrubEnd = (e: RPointerEvent<HTMLDivElement>) => {
    if (scrub === null) return;
    const f = fracAt(e.clientX);
    setScrub(null);
    const p = player.current;
    if (p && dur) {
      p.seekTo(f * dur, true);
      setTime(f * dur);
    }
  };

  const shown = scrub !== null ? scrub * dur : time;
  const pct = dur ? Math.min(100, (shown / dur) * 100) : 0;
  const full = fs || pseudoFs;
  const uiVisible = !preview && (showUi || !playing || !ready);

  return (
    <div
      ref={wrap}
      className="ytp"
      style={
        pseudoFs
          ? { position: 'fixed', inset: 0, zIndex: 1000, background: '#000', display: 'flex', alignItems: 'center' }
          : full
            ? { position: 'relative', width: '100%', height: '100%', background: '#000', display: 'flex', alignItems: 'center' }
            : { position: 'relative', aspectRatio: '16 / 9', width: '100%', borderRadius: radius, overflow: 'hidden', background: '#000', isolation: 'isolate' }
      }
    >
      <div style={{ position: 'relative', width: full ? 'min(100vw, calc(100vh * 16 / 9))' : '100%', aspectRatio: '16 / 9', margin: 'auto' }}>
        <div ref={mount} className="ytp-mount" style={{ position: 'absolute', inset: 0 }} />

        {/* Capa que recibe los toques: evita que aparezcan los controles de YouTube. */}
        <div
          onClick={() => (preview ? playForReal() : muted && playing ? unmute() : playing && !showUi ? poke() : togglePlay())}
          aria-hidden
          style={{
            position: 'absolute',
            inset: 0,
            cursor: 'pointer',
            background: preview ? 'rgba(0,0,0,.22)' : uiVisible ? 'linear-gradient(to top, rgba(0,0,0,.55), rgba(0,0,0,0) 45%)' : 'transparent',
            transition: 'background .25s',
          }}
        />

        {poster && !started && !failed && (
          <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
            {poster}
          </div>
        )}

        {/* En pausa o al terminar, YouTube pone encima su título, su ícono central y "Más videos".
            Este velo los tapa para que solo se vea nuestro botón. */}
        {started && !failed && (state === S.PAUSED || state === S.CUED || state === S.ENDED) && (
          <div aria-hidden className="ytp-veil" />
        )}

        {/* Tapa el ícono central de YouTube mientras aparece y se desvanece. */}
        {!failed && <div aria-hidden className="ytp-bezel-guard" style={{ opacity: bezel ? 1 : 0, transition: bezel ? 'none' : 'opacity .35s ease' }} />}

        {failed && (
          <p style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#fff', fontSize: 14, padding: 20, textAlign: 'center' }}>
            No pudimos cargar el video. Revisa tu conexión e inténtalo de nuevo.
          </p>
        )}

        {/* Botón central */}
        {/* Vista previa: botón "Play" mientras el video corre en silencio */}
        {preview && ready && !failed && (
          <button type="button" onClick={playForReal} className="ytp-preplay" aria-label="Reproducir el video con sonido desde el principio">
            <IconPlay size={28} />
          </button>
        )}

        {!preview && ready && (!playing || state === S.ENDED) && (
          <button type="button" onClick={togglePlay} aria-label={state === S.ENDED ? 'Ver de nuevo' : 'Reproducir'} className="ytp-big">
            {state === S.ENDED ? <IconReplay /> : <IconPlay size={28} />}
          </button>
        )}
        {(!ready || state === S.BUFFERING) && !failed && <span className="spin ytp-spin" aria-label="Cargando" />}

        {/* Activar sonido si el navegador empezó en silencio */}
        {!preview && ready && muted && (
          <button type="button" onClick={unmute} className="ytp-unmute">
            <IconMuted /> Activar sonido
          </button>
        )}

        {/* Barra inferior */}
        <div className="ytp-bar" style={{ opacity: uiVisible && ready ? 1 : 0, pointerEvents: uiVisible && ready ? 'auto' : 'none' }}>
          <button type="button" onClick={togglePlay} aria-label={playing ? 'Pausar' : 'Reproducir'} className="ytp-btn">
            {playing ? <IconPause /> : <IconPlay size={18} />}
          </button>
          <span className="ytp-time">
            {fmt(shown)} / {fmt(dur)}
          </span>
          <div
            ref={track}
            className="ytp-track"
            role="slider"
            aria-label="Progreso del video"
            aria-valuemin={0}
            aria-valuemax={Math.round(dur)}
            aria-valuenow={Math.round(shown)}
            tabIndex={0}
            onPointerDown={onScrubStart}
            onPointerMove={onScrubMove}
            onPointerUp={onScrubEnd}
            onPointerCancel={() => setScrub(null)}
            onKeyDown={(e) => {
              const p = player.current;
              if (!p || !dur) return;
              if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                e.preventDefault();
                const t = Math.min(dur, Math.max(0, p.getCurrentTime() + (e.key === 'ArrowRight' ? 10 : -10)));
                p.seekTo(t, true);
                setTime(t);
                poke();
              }
            }}
          >
            <div className="ytp-rail">
              <div className="ytp-fill" style={{ width: `${pct}%` }} />
              <div className="ytp-knob" style={{ left: `${pct}%` }} />
            </div>
          </div>
          <button type="button" onClick={toggleFs} aria-label={full ? 'Salir de pantalla completa' : 'Pantalla completa'} className="ytp-btn">
            {full ? <IconShrink /> : <IconExpand />}
          </button>
        </div>
      </div>
    </div>
  );
}

/* ——— Iconos ——— */
const sv = { fill: 'none', stroke: 'currentColor', strokeWidth: 2, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
function IconPlay({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.4-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" fill="currentColor" />
    </svg>
  );
}
function IconPause() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" aria-hidden>
      <rect x="6" y="4" width="4" height="16" rx="1.2" fill="currentColor" />
      <rect x="14" y="4" width="4" height="16" rx="1.2" fill="currentColor" />
    </svg>
  );
}
function IconExpand() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" aria-hidden {...sv}>
      <path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5" />
    </svg>
  );
}
function IconShrink() {
  return (
    <svg width={18} height={18} viewBox="0 0 24 24" aria-hidden {...sv}>
      <path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5" />
    </svg>
  );
}
function IconReplay() {
  return (
    <svg width={26} height={26} viewBox="0 0 24 24" aria-hidden {...sv}>
      <path d="M3 12a9 9 0 1 0 3-6.7L3 8" />
      <path d="M3 3v5h5" />
    </svg>
  );
}
function IconMuted() {
  return (
    <svg width={16} height={16} viewBox="0 0 24 24" aria-hidden {...sv}>
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      <path d="m22 9-6 6M16 9l6 6" />
    </svg>
  );
}
