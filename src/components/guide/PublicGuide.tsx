'use client';

import { useEffect } from 'react';
import type { ResourceInput } from '@/lib/resource';
import { GuideBody, GuideHeader, useGuideProgress, useHeaderScroll } from './GuideView';

/** Página pública: mismo contenido que la vista previa, con scroll de ventana. */
export function PublicGuide({ r, slug }: { r: ResourceInput; slug: string }) {
  const progress = useGuideProgress(`mr:progress:${slug}`);
  const header = useHeaderScroll();
  const { onScroll } = header;

  useEffect(() => {
    let raf = 0;
    const handler = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => onScroll(window.scrollY));
    };
    handler();
    window.addEventListener('scroll', handler, { passive: true });
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('scroll', handler);
    };
  }, [onScroll]);

  return (
    <div className="mz pub">
      <div
        className="pub-head"
        style={{
          position: 'fixed',
          top: 0,
          left: '50%',
          transform: 'translateX(-50%)',
          width: '100%',
          maxWidth: 480,
          height: 80,
          zIndex: 10,
          pointerEvents: 'none',
        }}
      >
        <GuideHeader float={header.float} hidden={header.hidden} r={r} />
      </div>
      <main className="pub-col pscroll" style={{ paddingTop: 74 }}>
        <GuideBody r={r} progress={progress} />
      </main>
    </div>
  );
}
