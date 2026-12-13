'use client';

import { useLayoutEffect, useRef, type ButtonHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from 'react';
import { I } from '../icons';

export function Switch({ on, label, onToggle }: { on: boolean; label: string; onToggle: () => void }) {
  return <button type="button" className={on ? 'sw on' : 'sw'} role="switch" aria-checked={on} aria-label={label} onClick={onToggle} />;
}

/**
 * Textarea que crece con su contenido. Con `single` imita un input de una
 * línea (clase .tx1 del diseño) pero acepta saltos de línea.
 */
export function AutoTextarea({ single, className = '', value, ...rest }: { single?: boolean; value: string } & TextareaHTMLAttributes<HTMLTextAreaElement>) {
  const ref = useRef<HTMLTextAreaElement>(null);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el || !single) return;
    el.style.height = '46px';
    el.style.height = `${Math.max(46, el.scrollHeight + 2)}px`;
  }, [value, single]);
  return <textarea ref={ref} {...rest} value={value} rows={single ? 1 : rest.rows} className={`inp ${single ? 'tx1 ' : ''}${className}`} />;
}

export function Hint({ children, error }: { children: ReactNode; error?: boolean }) {
  return error ? (
    <p className="hint" style={{ color: '#B42318', display: 'flex', alignItems: 'center', gap: 6 }}>
      <I.warn size={15} />
      {children}
    </p>
  ) : (
    <p className="hint">{children}</p>
  );
}

export function Label({ htmlFor, children, optional }: { htmlFor?: string; children: ReactNode; optional?: boolean }) {
  const extra = optional && <span style={{ fontWeight: 500, color: '#5C5C64' }}> (opcional)</span>;
  return htmlFor ? (
    <label className="lbl" htmlFor={htmlFor}>
      {children}
      {extra}
    </label>
  ) : (
    <p className="lbl">
      {children}
      {extra}
    </p>
  );
}

export function Overline({ children }: { children: ReactNode }) {
  return <p style={{ fontSize: 12.5, fontWeight: 700, letterSpacing: '.06em', color: '#5C5C64' }}>{children}</p>;
}

export const Divider = ({ margin = '2px 0' }: { margin?: string }) => <div style={{ height: 1, background: '#F0F0F2', margin }} />;

export function ToggleRow({ title, text, on, label, onToggle }: { title: string; text: string; on: boolean; label: string; onToggle: () => void }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: 14.5, fontWeight: 800 }}>{title}</p>
        <p style={{ fontSize: 13, color: '#5C5C64', marginTop: 2 }}>{text}</p>
      </div>
      <Switch on={on} label={label} onToggle={onToggle} />
    </div>
  );
}

type SectionProps = {
  icon: ReactNode;
  title: string;
  subtitle: string;
  open: boolean;
  onToggleOpen: () => void;
  /** Interruptor de la sección. Si no se pasa, la sección no se puede ocultar. */
  enabled?: boolean;
  onToggleEnabled?: () => void;
  switchLabel?: string;
  children: ReactNode;
  id?: string;
  /** Asa para arrastrar la sección y cambiar su orden. */
  handle?: SectionHandle;
};

export type SectionHandle = { label: string; dragging: boolean } & Pick<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'onPointerDown' | 'onPointerMove' | 'onPointerUp' | 'onPointerCancel' | 'onKeyDown'
>;

function DragHandle({ label, dragging, ...events }: SectionHandle) {
  return (
    <button type="button" className={dragging ? 'drag-h on' : 'drag-h'} aria-label={label} title="Arrastra para cambiar el orden" {...events}>
      <I.grip size={18} />
    </button>
  );
}

/** Tarjeta colapsable del formulario. */
export function Section({ icon, title, subtitle, open, onToggleOpen, enabled, onToggleEnabled, switchLabel, children, id, handle }: SectionProps) {
  const hasSwitch = enabled !== undefined && !!onToggleEnabled;
  // Con el interruptor apagado la flecha queda desactivada y la sección cerrada.
  const locked = hasSwitch && !enabled;
  const isOpen = open && !locked;
  const showBody = isOpen;
  const chevron = (
    <span style={{ color: '#5C5C64', opacity: locked ? 0.3 : 1, transition: 'opacity .15s' }}>
      {isOpen ? <I.chevUp size={20} /> : <I.chevDown size={20} />}
    </span>
  );
  // Al encender una sección cerrada, se abre para poder llenarla.
  const onSwitch = () => {
    if (locked && !open) onToggleOpen();
    onToggleEnabled?.();
  };
  const head = (
    <>
      <span className="ibox" style={{ width: 42, height: 42 }}>
        {icon}
      </span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontSize: 16.5, fontWeight: 800, letterSpacing: '-0.01em' }}>{title}</span>
        <span style={{ display: 'block', fontSize: 13.5, color: '#5C5C64', marginTop: 2 }}>{subtitle}</span>
      </span>
      {chevron}
    </>
  );
  const btnStyle = { display: 'flex', alignItems: 'center', gap: 14, border: 0, background: 'transparent', textAlign: 'left', cursor: 'pointer', color: '#0B0B0C', font: 'inherit' } as const;

  return (
    <section id={id} className="card" style={{ borderRadius: 20, overflow: 'hidden', scrollMarginTop: 24 }}>
      {hasSwitch ? (
        <div style={{ display: 'flex', alignItems: 'center', gap: 14, padding: handle ? '14px 18px 14px 8px' : '14px 18px 14px 22px' }}>
          {handle && <DragHandle {...handle} />}
          <button
            type="button"
            onClick={onToggleOpen}
            disabled={locked}
            aria-expanded={isOpen}
            title={locked ? 'Enciende el interruptor para abrir esta sección' : undefined}
            style={{ ...btnStyle, flex: 1, minWidth: 0, padding: '4px 0', cursor: locked ? 'default' : 'pointer' }}
          >
            {head}
          </button>
          <Switch on={!!enabled} label={switchLabel ?? `Incluir ${title}`} onToggle={onSwitch} />
        </div>
      ) : (
        <button type="button" onClick={onToggleOpen} aria-expanded={open} style={{ ...btnStyle, width: '100%', padding: '18px 22px' }}>
          {head}
        </button>
      )}
      {showBody && (
        <div className="fade" style={{ padding: '18px 22px 22px', borderTop: '1px solid #F2F2F4', display: 'flex', flexDirection: 'column', gap: 16 }}>
          {children}
        </div>
      )}
      {hasSwitch && !enabled && (
        <p style={{ padding: '12px 22px', background: '#FAFAFB', borderTop: '1px solid #F2F2F4', fontSize: 13.5, color: '#4F4F57', display: 'flex', alignItems: 'center', gap: 8 }}>
          <I.eyeOff size={17} />
          No aparecerá en la guía.
        </p>
      )}
    </section>
  );
}

export function AddButton({ children, onClick, ghost }: { children: ReactNode; onClick: () => void; ghost?: boolean }) {
  return ghost ? (
    <button type="button" className="btn btn-g btn-sm" style={{ height: 40, alignSelf: 'flex-start' }} onClick={onClick}>
      <I.plus size={16} sw={2} />
      {children}
    </button>
  ) : (
    <button type="button" className="btn btn-s btn-sm" style={{ height: 44, borderStyle: 'dashed' }} onClick={onClick}>
      <I.plus size={17} sw={2} />
      {children}
    </button>
  );
}
