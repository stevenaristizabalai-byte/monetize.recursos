import { z } from 'zod';
import { DEFAULT_SECTION_ORDER, DEFAULT_TOGGLES, KEYWORD_MAX, SECTION_IDS, SLUG_MAX, TOGGLE_KEYS, cleanSlug, normalizeKeyword, normalizeSectionOrder } from './resource';
import type { ResourceInput, Toggles } from './resource';

const text = (max: number) => z.string().max(max).default('');
const id = z.string().min(1).max(64);
const mediaUrl = z
  .string()
  .max(2048)
  .refine((v) => v.startsWith('/') || /^https?:\/\//i.test(v), 'URL de imagen no válida')
  .nullable()
  .default(null);

const toggles = z
  .object(Object.fromEntries(TOGGLE_KEYS.map((k) => [k, z.boolean().default(DEFAULT_TOGGLES[k])])) as Record<
    keyof Toggles,
    z.ZodDefault<z.ZodBoolean>
  >)
  .partial()
  .transform((t) => ({ ...DEFAULT_TOGGLES, ...t }) as Toggles);

export const resourceInputSchema = z.object({
  keyword: z
    .string()
    .transform(normalizeKeyword)
    .pipe(z.string().min(1, 'Escribe una palabra clave.').max(KEYWORD_MAX)),
  slug: z
    .string()
    .transform(cleanSlug)
    .pipe(z.string().min(1, 'Escribe un enlace para tu recurso.').max(SLUG_MAX)),
  title: text(300),
  description: text(2000),
  eyebrow: text(120),
  duration: text(120),
  level: text(120),
  videoUrl: text(2048),
  videoThumb: mediaUrl,
  learnTitle: text(200),
  learn: z.array(z.object({ id, text: text(500) })).max(50).default([]),
  checklistTitle: text(200),
  checklist: z.array(z.object({ id, text: text(500), detail: text(4000) })).max(50).default([]),
  modules: z
    .array(
      z.object({
        id,
        title: text(300),
        body: text(20000),
        tipTitle: text(300),
        tipText: text(4000),
        videoUrl: text(2048),
        videoThumb: mediaUrl,
        playBtn: z.boolean().optional(),
        prompts: z
          .array(z.object({ id, intro: text(4000), title: text(300), body: text(20000) }))
          .max(30)
          .default([]),
      }),
    )
    .max(50)
    .default([]),
  conTitle: text(300),
  conText: text(4000),
  fixTitle: text(300),
  fixText: text(4000),
  ctaTitle: text(300),
  ctaText: text(4000),
  ctaKicker: text(300),
  ctaImage: z.union([z.literal(''), mediaUrl]).nullable().default(null),
  ctaVideoUrl: text(2048),
  waText: text(120),
  waUrl: text(2048),
  communityText: text(120),
  communityUrl: text(2048),
  joinText: text(60),
  joinUrl: text(2048),
  footerText: text(300),
  toggles: toggles.default(DEFAULT_TOGGLES),
  sectionOrder: z
    .array(z.enum(SECTION_IDS))
    .max(SECTION_IDS.length * 2)
    .transform(normalizeSectionOrder)
    .default(DEFAULT_SECTION_ORDER),
}) satisfies z.ZodType<ResourceInput, unknown>;

export type ParsedResource = z.output<typeof resourceInputSchema>;
