import type { ReactNode } from 'react';

/** Íconos del diseño (trazo 24×24). */
type P = { size?: number; sw?: number };

function Svg({ size = 20, sw = 1.9, children }: P & { children: ReactNode }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={sw}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ flex: 'none', display: 'block' }}
    >
      {children}
    </svg>
  );
}

const WA_DOT =
  'M9 8.3c.2-.5.5-.6.8-.6h.5c.2 0 .4.1.5.4l.7 1.6c.1.2 0 .5-.1.6l-.5.6c-.1.2-.1.4 0 .5.6 1 1.4 1.8 2.4 2.4.2.1.4.1.5 0l.6-.6c.2-.2.4-.2.6-.1l1.6.7c.3.1.4.3.4.5v.5c0 .3-.2.6-.6.8-.6.3-1.4.4-2.1.2-1.4-.4-2.9-1.4-4-2.6-1.1-1.2-1.9-2.6-2.1-3.8-.1-.4 0-.7.1-1z';

export const I = {
  plus: (p: P) => <Svg {...p}><path d="M12 5v14M5 12h14" /></Svg>,
  folder: (p: P) => <Svg {...p}><path d="M3.5 7a2 2 0 0 1 2-2h4l2 2h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" /></Svg>,
  sidebar: (p: P) => <Svg {...p}><rect x="3.5" y="4.5" width="17" height="15" rx="2.5" /><path d="M9.5 4.5v15" /></Svg>,
  logout: (p: P) => <Svg {...p}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 16l-4-4 4-4M6 12h10" /></Svg>,
  chevUp: (p: P) => <Svg sw={2} {...p}><path d="M6 15l6-6 6 6" /></Svg>,
  chevDown: (p: P) => <Svg sw={2} {...p}><path d="M6 9l6 6 6-6" /></Svg>,
  info: (p: P) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></Svg>,
  tag: (p: P) => <Svg {...p}><path d="M3.5 12.5V4.5a1 1 0 0 1 1-1h8l8 8-9 9z" /><circle cx="8.5" cy="8.5" r="1.5" /></Svg>,
  warn: (p: P) => <Svg sw={2} {...p}><path d="M12 4l9 16H3z" /><path d="M12 10v4M12 17h.01" /></Svg>,
  check: (p: P) => <Svg sw={2.4} {...p}><path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>,
  video: (p: P) => <Svg {...p}><rect x="3" y="5" width="18" height="14" rx="3" /><path d="M10 9.5v5l4.5-2.5z" /></Svg>,
  list: (p: P) => <Svg {...p}><path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" /></Svg>,
  checkbox: (p: P) => <Svg {...p}><rect x="4" y="4" width="16" height="16" rx="4" /><path d="M8.5 12.2l2.4 2.4 4.6-5" /></Svg>,
  whatsapp: (p: P) => <Svg {...p}><path d="M3.6 20.4l1.3-4.2A8.6 8.6 0 1 1 8 19.2z" /><path d={WA_DOT} fill="currentColor" stroke="none" /></Svg>,
  play: (p: P) => <Svg sw={1.8} {...p}><path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none" /></Svg>,
  download: (p: P) => <Svg sw={2} {...p}><path d="M12 4v11M7 10l5 5 5-5M5 20h14" /></Svg>,
  upload: (p: P) => <Svg sw={2} {...p}><path d="M12 16V5M7 10l5-5 5 5M5 20h14" /></Svg>,
  eyeOff: (p: P) => <Svg {...p}><path d="M3 3l18 18" /><path d="M10.6 5.1A9.7 9.7 0 0 1 12 5c6 0 9.5 7 9.5 7a16 16 0 0 1-2.9 3.6M6.6 6.6C4 8.3 2.5 12 2.5 12S6 19 12 19a9 9 0 0 0 4.4-1.1" /></Svg>,
  eye: (p: P) => <Svg {...p}><path d="M2.5 12S6 5 12 5s9.5 7 9.5 7-3.5 7-9.5 7S2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></Svg>,
  x: (p: P) => <Svg sw={2} {...p}><path d="M6 6l12 12M18 6L6 18" /></Svg>,
  grip: (p: P) => (
    <Svg sw={1.8} {...p}>
      {[6, 12, 18].map((y) => [9, 15].map((x) => <circle key={`${x}-${y}`} cx={x} cy={y} r="1.2" fill="currentColor" />))}
    </Svg>
  ),
  trash: (p: P) => <Svg {...p}><path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13" /></Svg>,
  code: (p: P) => <Svg sw={2} {...p}><path d="M8 8l-4 4 4 4M16 8l4 4-4 4M13.5 5l-3 14" /></Svg>,
  link: (p: P) => <Svg {...p}><path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1" /><path d="M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" /></Svg>,
  copy: (p: P) => <Svg {...p}><rect x="9" y="9" width="11" height="11" rx="2.5" /><path d="M5 15V6a2 2 0 0 1 2-2h8" /></Svg>,
  external: (p: P) => <Svg {...p}><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" /></Svg>,
  clock: (p: P) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Svg>,
  bars: (p: P) => <Svg {...p}><path d="M5 19v-4M10 19v-8M15 19V8M20 19V5" /></Svg>,
  help: (p: P) => <Svg {...p}><circle cx="12" cy="12" r="9" /><path d="M9.5 9.5a2.5 2.5 0 0 1 4.8 1c0 1.7-2.3 2-2.3 3.5M12 17h.01" /></Svg>,
  users: (p: P) => <Svg {...p}><circle cx="9" cy="8" r="3.5" /><path d="M2.5 20a6.5 6.5 0 0 1 13 0" /><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M21.5 20a6.5 6.5 0 0 0-4-6" /></Svg>,
  pencil: (p: P) => <Svg {...p}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13.5 6.5l4 4" /></Svg>,
  search: (p: P) => <Svg sw={2} {...p}><circle cx="11" cy="11" r="6.5" /><path d="M20 20l-4.2-4.2" /></Svg>,
  bolt: (p: P) => <Svg {...p}><path d="M13 3L5 14h6l-1 7 8-11h-6z" /></Svg>,
};
