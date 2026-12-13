/**
 * Dominio de "recursos" (guías interactivas).
 * Este módulo es puro (sin dependencias de servidor) para poder usarse
 * en el editor, en la página pública y en las validaciones del servidor.
 */

export type LearnItem = { id: string; text: string };
export type ChecklistItem = { id: string; text: string; detail: string };
export type Prompt = { id: string; intro: string; title: string; body: string };
export type Module = {
  id: string;
  title: string;
  body: string;
  tipTitle: string;
  tipText: string;
  prompts: Prompt[];
};

export const TOGGLE_KEYS = [
  'video',
  'playBtn',
  'learn',
  'checklist',
  'modules',
  'con',
  'fix',
  'whatsapp', // sección completa de "Cierre y botones"
  'waBtn',
  'community',
  'ctaPlay',
  'joinBtn',
  'download', // sección "Descargar guía" (apagada por defecto)
] as const;
export type ToggleKey = (typeof TOGGLE_KEYS)[number];
export type Toggles = Record<ToggleKey, boolean>;

/**
 * Imagen del cierre:
 *  - null        → mascota de Monetize (valor por defecto)
 *  - ''          → sin imagen
 *  - 'https://…' → imagen subida
 */
export type CtaImage = string | null;

export type ResourceInput = {
  keyword: string;
  slug: string;
  title: string;
  description: string;
  eyebrow: string;
  duration: string;
  level: string;
  videoUrl: string;
  videoThumb: string | null;
  learnTitle: string;
  learn: LearnItem[];
  checklistTitle: string;
  checklist: ChecklistItem[];
  modules: Module[];
  conTitle: string;
  conText: string;
  fixTitle: string;
  fixText: string;
  ctaTitle: string;
  ctaText: string;
  ctaKicker: string;
  ctaImage: CtaImage;
  ctaVideoUrl: string;
  waText: string;
  waUrl: string;
  communityText: string;
  communityUrl: string;
  joinText: string;
  joinUrl: string;
  /** Sección "Descargar guía": el enlace (p. ej. Google Drive) nunca se muestra; vive detrás del botón. */
  downloadTitle: string;
  downloadText: string;
  downloadBtnText: string;
  downloadUrl: string;
  footerText: string;
  toggles: Toggles;
};

export type Resource = ResourceInput & {
  id: string;
  createdAt: string;
  updatedAt: string;
};

/** Datos mínimos de otros recursos para validar unicidad en el editor. */
export type ResourceRef = { id: string; title: string; keyword: string; slug: string };

/** Rutas que no pueden usarse como slug porque las usa la app. */
export const RESERVED_SLUGS = new Set([
  'admin',
  'login',
  'logout',
  'auth',
  'api',
  'media',
  'brand',
  'nuevo',
  '_next',
  'favicon.ico',
  'robots.txt',
  'sitemap.xml',
]);

export const KEYWORD_MAX = 40;
export const SLUG_MAX = 80;

const stripAccents = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '');

/** MAYÚSCULAS, sin espacios ni acentos; solo A-Z, 0-9, _ y -. */
export function normalizeKeyword(raw: string): string {
  return stripAccents(raw.toUpperCase())
    .replace(/[^A-Z0-9_-]+/g, '')
    .slice(0, KEYWORD_MAX);
}

/**
 * Normalización mientras se escribe: permite un guion al final para que la
 * persona pueda seguir escribiendo ("mi-" → "mi-enlace").
 */
export function normalizeSlugInput(raw: string): string {
  return stripAccents(raw.toLowerCase())
    .replace(/[^a-z0-9-]+/g, '-')
    .replace(/-{2,}/g, '-')
    .replace(/^-+/, '')
    .slice(0, SLUG_MAX);
}

/** Slug definitivo (sin guiones al inicio ni al final). */
export function cleanSlug(raw: string): string {
  return normalizeSlugInput(raw).replace(/^-+|-+$/g, '');
}

export function slugFromTitle(title: string): string {
  return cleanSlug(title.replace(/\n/g, ' '));
}

export type UniquenessResult = {
  keywordOwner: ResourceRef | null;
  slugOwner: ResourceRef | null;
  slugReserved: boolean;
  slugSuggestion: string;
};

export function checkUniqueness(
  keyword: string,
  slug: string,
  others: ResourceRef[],
  selfId?: string | null,
): UniquenessResult {
  const pool = others.filter((r) => r.id !== selfId);
  const kw = normalizeKeyword(keyword);
  const sl = cleanSlug(slug);
  const keywordOwner = kw ? pool.find((r) => r.keyword === kw) ?? null : null;
  const slugOwner = sl ? pool.find((r) => r.slug === sl) ?? null : null;
  const slugReserved = RESERVED_SLUGS.has(sl);
  const taken = (s: string) => RESERVED_SLUGS.has(s) || pool.some((r) => r.slug === s);
  let n = 2;
  let suggestion = `${sl}-${n}`;
  while (taken(suggestion)) suggestion = `${sl}-${++n}`;
  return { keywordOwner, slugOwner, slugReserved, slugSuggestion: suggestion };
}

/** Solo enlaces http(s): evita `javascript:` y similares en la página pública. */
export function safeHref(url: string | null | undefined): string | undefined {
  const v = (url ?? '').trim();
  if (!v) return undefined;
  const withProto = /^[a-z][a-z0-9+.-]*:/i.test(v) ? v : `https://${v}`;
  try {
    const u = new URL(withProto);
    return u.protocol === 'http:' || u.protocol === 'https:' ? u.toString() : undefined;
  } catch {
    return undefined;
  }
}

/** Ruta pública del botón de descarga: redirige al enlace real sin mostrarlo en la página. */
export const downloadPath = (slug: string) => `/${slug}/descargar`;

/**
 * Enlace al que lleva el botón "Descargar guía". Si es un archivo de Google Drive,
 * lo convierte en descarga directa; si es un Doc/Slides/Sheet de Google, lo exporta en PDF.
 * Carpetas y otros enlaces se abren tal cual.
 */
export function downloadHref(url: string | null | undefined): string | undefined {
  const href = safeHref(url);
  if (!href) return undefined;
  const u = new URL(href);
  const host = u.hostname.replace(/^www\./, '');
  const okId = (v: string | null | undefined) => (v && /^[A-Za-z0-9_-]{10,}$/.test(v) ? v : null);
  if (host === 'drive.google.com') {
    const m = u.pathname.match(/^\/file\/d\/([^/]+)/);
    const id = okId(m?.[1]) ?? (['/open', '/uc'].includes(u.pathname) ? okId(u.searchParams.get('id')) : null);
    if (id) {
      const rk = u.searchParams.get('resourcekey');
      return `https://drive.google.com/uc?export=download&id=${id}${rk ? `&resourcekey=${encodeURIComponent(rk)}` : ''}`;
    }
    return href;
  }
  if (host === 'docs.google.com') {
    const m = u.pathname.match(/^\/(document|presentation|spreadsheets)\/d\/([^/]+)/);
    const id = okId(m?.[2]);
    if (m && id) return `https://docs.google.com/${m[1]}/d/${id}/export?format=pdf`;
  }
  return href;
}

export type VideoPlatform = 'youtube' | 'loom' | 'vimeo' | null;

export function videoPlatform(url: string | null | undefined): VideoPlatform {
  const v = (url ?? '').toLowerCase();
  if (v.includes('loom')) return 'loom';
  if (v.includes('vimeo')) return 'vimeo';
  if (v.includes('youtu')) return 'youtube';
  return null;
}

/** Convierte "1m30s", "90s" o "90" en segundos (parámetro t= de YouTube). */
function seconds(v: string | null): number {
  if (!v) return 0;
  if (/^\d+$/.test(v)) return Number(v);
  const m = v.match(/^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s)?$/);
  return m ? Number(m[1] ?? 0) * 3600 + Number(m[2] ?? 0) * 60 + Number(m[3] ?? 0) : 0;
}

/** ID y segundo de inicio de un enlace de YouTube (watch, youtu.be, shorts, live, embed), o null. */
export function youtubeInfo(url: string | null | undefined): { id: string; start: number } | null {
  const href = safeHref(url);
  if (!href) return null;
  const u = new URL(href);
  const host = u.hostname.replace(/^(www\.|m\.)/, '');
  if (!['youtu.be', 'youtube.com', 'youtube-nocookie.com', 'music.youtube.com'].includes(host)) return null;
  const parts = u.pathname.split('/').filter(Boolean);
  const ok = (v: string | null | undefined) => (v && /^[A-Za-z0-9_-]{6,20}$/.test(v) ? v : null);
  const id =
    host === 'youtu.be'
      ? ok(parts[0])
      : ok(u.searchParams.get('v')) ?? (['shorts', 'embed', 'live', 'v'].includes(parts[0]) ? ok(parts[1]) : null);
  return id ? { id, start: seconds(u.searchParams.get('t') ?? u.searchParams.get('start')) } : null;
}

/**
 * Enlace para reproducir el video dentro de la guía (iframe), o null si la plataforma
 * no se puede insertar. Admite YouTube, Vimeo (incluidos los privados con hash) y Loom.
 * Empieza a reproducirse al abrirse.
 */
export function videoEmbedUrl(url: string | null | undefined): string | null {
  const href = safeHref(url);
  if (!href) return null;
  const yt = youtubeInfo(href);
  if (yt) return `https://www.youtube-nocookie.com/embed/${yt.id}?autoplay=1&playsinline=1&rel=0&modestbranding=1${yt.start ? `&start=${yt.start}` : ''}`;
  const u = new URL(href);
  const host = u.hostname.replace(/^(www\.|m\.)/, '');
  const parts = u.pathname.split('/').filter(Boolean);
  const id = (v: string | undefined, re: RegExp) => (v && re.test(v) ? v : null);

  if (host === 'vimeo.com' || host === 'player.vimeo.com') {
    const nums = parts.filter((p) => /^\d+$/.test(p));
    const vid = nums[0];
    if (!vid) return null;
    const after = parts[parts.indexOf(vid) + 1];
    const hash = u.searchParams.get('h') ?? (after && /^[a-f0-9]{6,}$/i.test(after) ? after : null);
    return `https://player.vimeo.com/video/${vid}?autoplay=1&playsinline=1${hash ? `&h=${hash}` : ''}`;
  }
  if (host === 'loom.com') {
    const vid = ['share', 'embed'].includes(parts[0]) ? id(parts[1], /^[A-Za-z0-9]{10,64}$/) : null;
    return vid ? `https://www.loom.com/embed/${vid}?autoplay=1` : null;
  }
  return null;
}

export const PLATFORM_NAME: Record<Exclude<VideoPlatform, null>, string> = {
  youtube: 'YouTube',
  loom: 'Loom',
  vimeo: 'Vimeo',
};

export const uid = (prefix = 'x') =>
  `${prefix}${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

export const DEFAULT_TOGGLES: Toggles = {
  video: true,
  playBtn: true,
  learn: true,
  checklist: true,
  modules: true,
  con: true,
  fix: true,
  whatsapp: true,
  waBtn: true,
  community: true,
  ctaPlay: true,
  joinBtn: true,
  download: false,
};

/** Plantilla para "Crear recurso": textos de marca listos, contenido vacío. */
export function newResourceDraft(): ResourceInput {
  return {
    keyword: '',
    slug: '',
    title: '',
    description: '',
    eyebrow: 'Guía práctica',
    duration: '',
    level: '',
    videoUrl: '',
    videoThumb: null,
    learnTitle: 'Lo que aprenderás',
    learn: [{ id: uid('l'), text: '' }],
    checklistTitle: 'Checklist para empezar',
    checklist: [{ id: uid('i'), text: '', detail: '' }],
    modules: [{ id: uid('m'), title: '', body: '', tipTitle: '', tipText: '', prompts: [] }],
    conTitle: '¡Terminaste la guía!',
    conText: '',
    fixTitle: '¿Algo salió mal?',
    fixText:
      'Vuelve a ver el video en la parte donde te quedaste y revisa la nota al final de cada módulo. Si sigues con dudas, escríbenos en el grupo de WhatsApp.',
    ctaTitle: '¿Quieres aprender más?',
    ctaText:
      'Únete a nuestra lista de espera para la comunidad de aprendizaje en IA y negocios digitales y descubre nuevos recursos, herramientas y talleres en vivo para construir tu futuro con IA.',
    ctaKicker: '¡Sé de los primeros en acceder a Monetize!',
    ctaImage: null,
    ctaVideoUrl: '',
    waText: 'Unirme al grupo de WhatsApp',
    waUrl: '',
    communityText: 'Entrar a la comunidad de Monetize',
    communityUrl: '',
    joinText: 'Unirme',
    joinUrl: '',
    downloadTitle: 'Descarga la guía',
    downloadText: 'Llévatela en PDF para tenerla siempre a mano.',
    downloadBtnText: 'Descargar guía',
    downloadUrl: '',
    footerText: 'Creado por Steven Aristizabal, Founder de Monetize',
    toggles: { ...DEFAULT_TOGGLES },
  };
}

/** Rellena campos faltantes (p. ej. filas antiguas o JSON incompleto). */
export function withDefaults<T extends Partial<ResourceInput>>(r: T): ResourceInput & T {
  const base = newResourceDraft();
  const merged = { ...base, learn: [], checklist: [], modules: [], ...r } as ResourceInput & T;
  merged.toggles = { ...DEFAULT_TOGGLES, ...(r.toggles ?? {}) };
  return merged;
}

export function toRef(r: Resource): ResourceRef {
  return { id: r.id, title: r.title, keyword: r.keyword, slug: r.slug };
}

/** Título en una sola línea (para tablas, metadatos y modales). */
export const plainTitle = (t: string) => t.replace(/\s*\n\s*/g, ' ').trim() || 'Recurso sin título';
