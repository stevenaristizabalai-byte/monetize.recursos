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

export type VideoPlatform = 'youtube' | 'loom' | 'vimeo' | null;

export function videoPlatform(url: string | null | undefined): VideoPlatform {
  const v = (url ?? '').toLowerCase();
  if (v.includes('loom')) return 'loom';
  if (v.includes('vimeo')) return 'vimeo';
  if (v.includes('youtu')) return 'youtube';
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
