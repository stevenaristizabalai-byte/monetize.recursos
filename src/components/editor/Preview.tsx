'use client';

import { useRef, useState, type PointerEvent } from 'react';
import { I } from '../icons';
import { GuideBody, GuideHeader, useGuideProgress, useHeaderScroll } from '../guide/GuideView';
import type { ResourceInput } from '@/lib/resource';

/** Vista previa móvil en vivo, con scroll propio y arrastre con el ratón. */
export function Preview({ r }: { r: ResourceInput }) {
  const progress = useGuideProgress();
  const header = useHeaderScroll();
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ y: number; top: number } | null>(null);
  const [dragging, setDragging] = useState(false);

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
    if (drag.current && ref.current) ref.current.scrollTop = drag.current.top - (e.clientY - drag.current.y);
  };
  const dragEnd = () => {
    if (drag.current) {
      drag.current = null;
      setDragging(false);
    }
  };

  return (
    <aside aria-label="Vista previa" className="ed-preview" style={{ position: 'sticky', top: 24, display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div
        style={{
          position: 'relative',
          borderRadius: 34,
          border: '1px solid #E4E4E8',
          boxShadow: '0 20px 50px rgba(11,11,12,.07)',
          overflow: 'hidden',
          clipPath: 'inset(0 round 34px)',
          isolation: 'isolate',
          background: '#FFFFFF',
        }}
      >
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
            height: 'min(780px, calc(100vh - 120px))',
            overflowY: 'auto',
            background: '#FFFFFF',
            paddingTop: 74,
            cursor: dragging ? 'grabbing' : 'grab',
            userSelect: dragging ? 'none' : 'auto',
          }}
        >
          <GuideBody r={r} progress={progress} preview />
        </div>
      </div>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 10, padding: '0 4px' }}>
        <p style={{ fontSize: 12.5, color: '#5C5C64' }}>Vista previa en vivo</p>
        <div style={{ display: 'flex', gap: 6 }}>
          <button type="button" className="ib" onClick={() => scrollTo(0)} aria-label="Ir al inicio de la vista previa">
            <I.chevUp size={18} />
          </button>
          <button type="button" className="ib" onClick={() => scrollTo((ref.current?.scrollTop ?? 0) + 320)} aria-label="Bajar en la vista previa">
            <I.chevDown size={18} />
          </button>
        </div>
      </div>
    </aside>
  );
}
