/** Miniatura por defecto del video (degradado de marca + robot). */
export function DefaultThumb() {
  return (
    <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(110deg, #2C3135 0%, #181B1E 55%, #0F1113 100%)' }}>
      <img
        src="/brand/logo-simbolo.png"
        alt=""
        style={{ position: 'absolute', left: '5%', top: '9%', height: '9%', width: 'auto', filter: 'invert(1)' }}
      />
      <img
        src="/brand/robot.png"
        alt=""
        style={{
          position: 'absolute',
          right: '3%',
          bottom: 0,
          height: '78%',
          width: 'auto',
          WebkitMaskImage: 'linear-gradient(to right, transparent 0%, #000 32%)',
          maskImage: 'linear-gradient(to right, transparent 0%, #000 32%)',
        }}
      />
    </div>
  );
}

/**
 * Botón de reproducir: círculo oscuro translúcido, sin borde, igual al del
 * reproductor de YouTube de la guía (.ytp-big / .ytp-preplay en globals.css).
 */
export function PlayBadge({ size = 60, icon = 28, shadow = false }: { size?: number; icon?: number; shadow?: boolean }) {
  return (
    <span
      style={{
        width: size,
        height: size,
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'rgba(0,0,0,.5)',
        color: '#FFFFFF',
        boxShadow: shadow ? '0 6px 18px rgba(0,0,0,.18)' : undefined,
      }}
    >
      <svg width={icon} height={icon} viewBox="0 0 24 24" aria-hidden="true" style={{ display: 'block' }}>
        <path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.4-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5Z" fill="currentColor" />
      </svg>
    </span>
  );
}
