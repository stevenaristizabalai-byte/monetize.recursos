'use client';

import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent } from 'react';
import { I } from '../icons';
import { GuideBody, GuideHeader, useGuideProgress, useHeaderScroll } from '../guide/GuideView';
import type { ResourceInput } from '@/lib/resource';

/* iPhone 17 Pro Max: pantalla de 440 × 956 puntos (el ancho real que ve un visitante). */
const SCREEN_W = 440;
const SCREEN_H = 956;
const BEZEL = 14; // borde de titanio + marco negro
const PHONE_W = SCREEN_W + BEZEL * 2;
const PHONE_H = SCREEN_H + BEZEL * 2;
const STATUS_H = 62; // barra de estado con la Dynamic Island
const CONTROLS_H = 56; // fila "Vista previa en vivo" bajo el teléfono
const MIN_SCALE = 0.45;

const useIsoLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Escala el teléfono para que quepa entero en la ventana, sin tener que bajar. */
function usePhoneScale(ref: React.RefObject<HTMLElement | null>) {
  const [scale, setScale] = useState(0.75);
  useIsoLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    // Distancia desde el borde superior del documento al teléfono (con la página arriba del todo).
    const offsetTop = el.getBoundingClientRect().top + window.scrollY;
    const narrow = window.matchMedia('(max-width:1100px)');
    const update = () => {
      const top = Math.min(offsetTop, 140);
      let s = (window.innerHeight - top - CONTROLS_H - 16) / PHONE_H;
      if (narrow.matches) {
        const w = Math.min(400, el.parentElement?.clientWidth ?? 400);
        s = Math.min(s, w / PHONE_W);
      }
      setScale(Math.max(MIN_SCALE, Math.min(1, s)));
    };
    update();
    window.addEventListener('resize', update);
    narrow.addEventListener('change', update);
    return () => {
      window.removeEventListener('resize', update);
      narrow.removeEventListener('change', update);
    };
  }, [ref]);
  return scale;
}

function StatusBar() {
  return (
    <div
      aria-hidden
      style={{
        position: 'absolute',
        top: 0,
        left: 0,
        right: 0,
        height: STATUS_H,
        zIndex: 5,
        background: '#FFFFFF',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        padding: '4px 34px 0 50px',
        color: '#0B0B0C',
        pointerEvents: 'none',
      }}
    >
      <span style={{ fontSize: 17, fontWeight: 600, letterSpacing: '-0.01em', fontFamily: '-apple-system, BlinkMacSystemFont, "Inter", sans-serif' }}>9:41</span>
      {/* Dynamic Island */}
      <div style={{ position: 'absolute', top: 11, left: '50%', transform: 'translateX(-50%)', width: 126, height: 37, borderRadius: 20, background: '#000' }} />
      <span style={{ display: 'flex', alignItems: 'center', gap: 7 }}>
        <svg width="19" height="12" viewBox="0 0 19 12" fill="#0B0B0C">
          <rect x="0" y="8" width="3.2" height="4" rx="1" />
          <rect x="5" y="5.5" width="3.2" height="6.5" rx="1" />
          <rect x="10" y="3" width="3.2" height="9" rx="1" />
          <rect x="15" y="0" width="3.2" height="12" rx="1" />
        </svg>
        <svg width="17" height="12" viewBox="0 0 17 12" fill="#0B0B0C">
          <path d="M8.5 2.3c2.4 0 4.6.9 6.3 2.5l1.2-1.2A10.6 10.6 0 0 0 8.5.6 10.6 10.6 0 0 0 1 3.6l1.2 1.2a8.9 8.9 0 0 1 6.3-2.5Z" />
          <path d="M8.5 5.6c1.5 0 2.9.6 4 1.6l1.2-1.2a7.4 7.4 0 0 0-10.4 0l1.2 1.2c1.1-1 2.5-1.6 4-1.6Z" />
          <path d="M8.5 8.9c.6 0 1.2.2 1.6.6L8.5 11.2 6.9 9.5c.4-.4 1-.6 1.6-.6Z" />
        </svg>
        <svg width="27" height="13" viewBox="0 0 27 13" fill="none">
          <rect x=".5" y=".5" width="23" height="12" rx="3.8" stroke="#0B0B0C" opacity=".4" />
          <rect x="2" y="2" width="20" height="9" rx="2.5" fill="#0B0B0C" />
          <path d="M25 4.5v4c.8-.3 1.3-1.1 1.3-2s-.5-1.7-1.3-2Z" fill="#0B0B0C" opacity=".45" />
        </svg>
      </span>
    </div>
  );
}

/** Botones laterales del teléfono (acción, volumen, encendido, Control de Cámara). */
function SideButtons() {
  const btn = (side: 'left' | 'right', top: number, h: number): CSSProperties => ({
    position: 'absolute',
    [side]: -3,
    top,
    width: 4,
    height: h,
    borderRadius: side === 'left' ? '2px 0 0 2px' : '0 2px 2px 0',
    background: 'linear-gradient(90deg,#5d5d62,#8a8a90,#5d5d62)',
  });
  return (
    <>
      <div aria-hidden style={btn('left', 190, 36)} />
      <div aria-hidden style={btn('left', 262, 68)} />
      <div aria-hidden style={btn('left', 344, 68)} />
      <div aria-hidden style={btn('right', 290, 104)} />
      <div aria-hidden style={btn('right', 640, 62)} />
    </>
  );
}

/** Vista previa en vivo dentro de un iPhone 17 Pro Max a escala real, ajustado a la ventana. */
export function Preview({ r }: { r: ResourceInput }) {
  const progress = useGuideProgress();
  const header = useHeaderScroll();
  const asideRef = useRef<HTMLElement>(null);
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; top: number } | null>(null);
  const [dragging, setDragging] = useState(false);
  const scale = usePhoneScale(asideRef);

  const scrollTo = (top: number) => {
    const el = ref.current;
    if (!el) return;
    el.scrollTo({ top, behavior: 'smooth' });
  };

  const dragStart = (e: PointerEvent<HTMLDivElement>) => {
    const target = e.target as HTMLElement;
    if (e.pointerType !== 'mouse' || !ref.current || target.closest('button, a, input, textarea, label, .pbox')) return;
    drag.current = { y: e.clientY, top: ref.current.scrollTop };
    setDragging(true);
  };
  const dragMove = (e: PointerEvent<HTMLDivElement>) => {
    // El teléfono está escalado: se corrige para que el arrastre siga al ratón 1:1.
    if (drag.current && ref.current) ref.current.scrollTop = drag.current.top - (e.clientY - drag.current.y) / scale;
  };
  const dragEnd = () => {
    if (drag.current) {
      drag.current = null;
      setDragging(false);
    }
  };

  return (
    <aside
      ref={asideRef}
      aria-label="Vista previa"
      className="ed-preview"
      style={{ position: 'sticky', top: 24, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 14, width: PHONE_W * scale }}
    >
      <div style={{ width: PHONE_W * scale, height: PHONE_H * scale, position: 'relative' }}>
        <div
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            width: PHONE_W,
            height: PHONE_H,
            transform: `scale(${scale})`,
            transformOrigin: 'top left',
          }}
        >
          <SideButtons />
          {/* Marco de titanio */}
          <div
            style={{
              position: 'absolute',
              inset: 0,
              borderRadius: 72,
              padding: 3,
              background: 'linear-gradient(145deg,#9a9aa0 0%,#4b4b50 30%,#2c2c30 55%,#6a6a70 100%)',
              boxShadow: '0 40px 80px rgba(11,11,12,.18), 0 12px 24px rgba(11,11,12,.12)',
            }}
          >
            {/* Bisel negro */}
            <div style={{ width: '100%', height: '100%', borderRadius: 69, background: '#050506', padding: BEZEL - 3 }}>
              {/* Pantalla */}
              <div
                style={{
                  position: 'relative',
                  width: SCREEN_W,
                  height: SCREEN_H,
                  borderRadius: 58,
                  overflow: 'hidden',
                  clipPath: 'inset(0 round 58px)',
                  isolation: 'isolate',
                  background: '#FFFFFF',
                }}
              >
                <StatusBar />
                <div style={{ position: 'absolute', top: STATUS_H, left: 0, right: 0, bottom: 0, overflow: 'hidden', isolation: 'isolate' }}>
                  <GuideHeader float={header.float} hidden={header.hidden} r={r} preview />
                  <div
                    ref={ref}
                    className="pscroll"
                    onScroll={(e) => header.onScroll(e.currentTarget.scrollTop)}
                    onPointerDown={dragStart}
                    onPointerMove={dragMove}
                    onPointerUp={dragEnd}
                    onPointerLeave={dragEnd}
                    tabIndex={0}
                    aria-label="Vista previa de la guía, desliza para recorrerla"
                    style={{
                      height: '100%',
                      overflowY: 'auto',
                      background: '#FFFFFF',
                      paddingTop: 74,
                      paddingBottom: 28,
                      cursor: dragging ? 'grabbing' : 'grab',
                      userSelect: dragging ? 'none' : 'auto',
                    }}
                  >
                    <GuideBody r={r} progress={progress} preview />
                  </div>
                </div>
                {/* Indicador de inicio */}
                <div
                  aria-hidden
                  style={{ position: 'absolute', bottom: 9, left: '50%', transform: 'translateX(-50%)', width: 150, height: 5, borderRadius: 3, background: '#0B0B0C', zIndex: 6, pointerEvents: 'none' }}
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '0 4px', width: '100%', minWidth: 260 }}>
        <p style={{ fontSize: 12.5, color: '#5C5C64' }}>Vista previa · iPhone 17 Pro Max</p>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="ib" onClick={() => scrollTo(0)} aria-label="Ir al inicio de la vista previa">
            <I.chevUp size={18} />
          </button>
          <button type="button" className="ib" onClick={() => scrollTo((ref.current?.scrollTop ?? 0) + 480)} aria-label="Bajar en la vista previa">
            <I.chevDown size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}
