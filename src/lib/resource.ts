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
  /** Video opcional del módulo (YouTube, Loom o Vimeo). Vacío o ausente: sin video. */
  videoUrl?: string;
  /** Imagen propia del video del módulo (opcional). */
  videoThumb?: string | null;
  /** Botón de reproducir encima de la imagen. Ausente (módulos anteriores): se muestra. */
  playBtn?: boolean;
};

/** Módulo nuevo: vacío, sin video y con el botón de reproducir apagado. */
export const newModule = (): Module => ({ id: uid('m'), title: '', body: '', tipTitle: '', tipText: '', prompts: [], videoUrl: '', videoThumb: null, playBtn: false });

export const TOGGLE_KEYS = [
  'video',
  'playBtn',
  'learn',
  'checklist',
  'modules',
  'con',
  'fix',
  'whatsapp', // sección completa de "Cierre" (imagen, título y mensaje)
  'buttons', // sección "Botones" (frase destacada, WhatsApp y comunidad)
  'waBtn',
  'community',
  'ctaPlay',
  'joinBtn',
] as const;
export type ToggleKey = (typeof TOGGLE_KEYS)[number];
export type Toggles = Record<ToggleKey, boolean>;

/**
 * Secciones de "Contenido de la guía" que el admin puede reordenar arrastrándolas.
 * "Información" (título, descripción, tiempo y nivel) va siempre arriba y no se mueve.
 */
export const SECTION_IDS = ['video', 'learn', 'checklist', 'modules', 'whatsapp', 'buttons'] as const;
export type SectionId = (typeof SECTION_IDS)[number];
export const DEFAULT_SECTION_ORDER: SectionId[] = [...SECTION_IDS];

/**
 * Deja un orden válido: sin repetidos ni desconocidos, y con las que falten al final.
 * Excepción: si falta "Botones" (guías de antes de separarla del "Cierre"), va justo
 * después del "Cierre", donde estaba antes.
 */
export function normalizeSectionOrder(raw: unknown): SectionId[] {
  const list = Array.isArray(raw) ? raw : [];
  const out: SectionId[] = [];
  for (const v of list) if ((SECTION_IDS as readonly unknown[]).includes(v) && !out.includes(v as SectionId)) out.push(v as SectionId);
  if (!out.includes('buttons') && out.includes('whatsapp')) out.splice(out.indexOf('whatsapp') + 1, 0, 'buttons');
  for (const v of SECTION_IDS) if (!out.includes(v)) out.push(v);
  return out;
}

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
  footerText: string;
  toggles: Toggles;
  /** Orden de las secciones de contenido en la guía. */
  sectionOrder: SectionId[];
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
  buttons: true,
  waBtn: true,
  community: true,
  ctaPlay: true,
  joinBtn: true,
};

/**
 * Interruptores de una guía nueva: todos apagados, el admin los va activando.
 * (DEFAULT_TOGGLES se mantiene en `true` para no apagar nada en guías ya
 * guardadas a las que les falte algún interruptor.)
 */
export const NEW_RESOURCE_TOGGLES: Toggles = Object.fromEntries(
  TOGGLE_KEYS.map((k) => [k, false]),
) as Toggles;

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
    modules: [newModule()],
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
    footerText: 'Monetize | Steven Aristizábal',
    toggles: { ...NEW_RESOURCE_TOGGLES },
    sectionOrder: [...DEFAULT_SECTION_ORDER],
  };
}

/** Rellena campos faltantes (p. ej. filas antiguas o JSON incompleto). */
export function withDefaults<T extends Partial<ResourceInput>>(r: T): ResourceInput & T {
  const base = newResourceDraft();
  const merged = { ...base, learn: [], checklist: [], modules: [], ...r } as ResourceInput & T;
  merged.toggles = { ...DEFAULT_TOGGLES, ...(r.toggles ?? {}) };
  // Guías de antes de separar "Botones" del "Cierre": los botones se ven igual que antes.
  if (r.toggles && typeof (r.toggles as Partial<Toggles>).buttons !== 'boolean') merged.toggles.buttons = merged.toggles.whatsapp;
  merged.sectionOrder = normalizeSectionOrder(r.sectionOrder);
  return merged;
}

export function toRef(r: Resource): ResourceRef {
  return { id: r.id, title: r.title, keyword: r.keyword, slug: r.slug };
}

/** Título en una sola línea (para tablas, metadatos y modales). */
export const plainTitle = (t: string) => t.replace(/\s*\n\s*/g, ' ').trim() || 'Recurso sin título';
