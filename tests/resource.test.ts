import { describe, expect, it } from 'vitest';
import { checkUniqueness, cleanSlug, normalizeKeyword, normalizeSlugInput, safeHref, slugFromTitle, videoPlatform, withDefaults, newResourceDraft, TOGGLE_KEYS, DEFAULT_SECTION_ORDER, normalizeSectionOrder, type Toggles, type SectionId } from '@/lib/resource';
import { resourceInputSchema } from '@/lib/schema';
import { SAMPLE_RESOURCE } from '@/lib/sample';
import { signSession, verifySession } from '@/lib/session-token';

describe('palabra clave', () => {
  it('convierte a MAYÚSCULAS y quita espacios y acentos', () => {
    expect(normalizeKeyword('  claude código ')).toBe('CLAUDECODIGO');
    expect(normalizeKeyword('Agéntes ñ_1-x!')).toBe('AGENTESN_1-X');
  });
});

describe('slug', () => {
  it('normaliza mientras se escribe y limpia al guardar', () => {
    expect(normalizeSlugInput('Mi Guía  de IA')).toBe('mi-guia-de-ia');
    expect(normalizeSlugInput('mi-')).toBe('mi-');
    expect(cleanSlug('--Hola Mundo--')).toBe('hola-mundo');
    expect(slugFromTitle('Claude Code\ndesde cero')).toBe('claude-code-desde-cero');
  });

  it('detecta duplicados, reservados y sugiere alternativa', () => {
    const others = [
      { id: '1', title: 'Claude', keyword: 'CLAUDE', slug: 'claude-code' },
      { id: '2', title: 'Otro', keyword: 'OTRO', slug: 'claude-code-2' },
    ];
    const u = checkUniqueness('claude', 'claude-code', others, null);
    expect(u.keywordOwner?.id).toBe('1');
    expect(u.slugOwner?.id).toBe('1');
    expect(u.slugSuggestion).toBe('claude-code-3');
    // El propio recurso no cuenta como duplicado.
    const self = checkUniqueness('CLAUDE', 'claude-code', others, '1');
    expect(self.keywordOwner).toBeNull();
    expect(self.slugOwner).toBeNull();
    expect(checkUniqueness('X', 'admin', others).slugReserved).toBe(true);
  });
});

describe('enlaces', () => {
  it('solo permite http(s)', () => {
    expect(safeHref('javascript:alert(1)')).toBeUndefined();
    expect(safeHref('chat.whatsapp.com/abc')).toBe('https://chat.whatsapp.com/abc');
    expect(safeHref('')).toBeUndefined();
    expect(safeHref('http://x.com')).toBe('http://x.com/');
  });
  it('detecta la plataforma de video', () => {
    expect(videoPlatform('https://youtu.be/x')).toBe('youtube');
    expect(videoPlatform('https://www.loom.com/share/x')).toBe('loom');
    expect(videoPlatform('https://vimeo.com/1')).toBe('vimeo');
    expect(videoPlatform('https://x.com')).toBeNull();
  });
});

describe('esquema del servidor', () => {
  it('acepta el recurso de ejemplo y normaliza clave y slug', () => {
    const r = resourceInputSchema.parse({ ...SAMPLE_RESOURCE, keyword: 'claude ia', slug: '-Claude Code-' });
    expect(r.keyword).toBe('CLAUDEIA');
    expect(r.slug).toBe('claude-code');
    expect(r.toggles.video).toBe(true);
  });
  it('rechaza palabra clave o slug vacíos', () => {
    const bad = resourceInputSchema.safeParse({ ...SAMPLE_RESOURCE, keyword: '  ' });
    expect(bad.success).toBe(false);
    expect(bad.error?.issues[0].path[0]).toBe('keyword');
    expect(resourceInputSchema.safeParse({ ...SAMPLE_RESOURCE, slug: '---' }).success).toBe(false);
  });
  it('rechaza imágenes con protocolos peligrosos', () => {
    expect(resourceInputSchema.safeParse({ ...SAMPLE_RESOURCE, videoThumb: 'javascript:x' }).success).toBe(false);
  });
  it('completa interruptores faltantes', () => {
    const r = resourceInputSchema.parse({ ...SAMPLE_RESOURCE, toggles: { video: false } });
    expect(r.toggles.video).toBe(false);
    expect(r.toggles.modules).toBe(true);
    expect(withDefaults({ title: 'x' }).toggles.joinBtn).toBe(true);
  });
  it('una guía nueva empieza con todos los interruptores apagados', () => {
    const t = newResourceDraft().toggles;
    expect(Object.values(t).length).toBe(TOGGLE_KEYS.length);
    expect(Object.values(t).every((v) => v === false)).toBe(true);
  });
});

describe('orden de las secciones', () => {
  it('guías antiguas y nuevas usan el orden de siempre', () => {
    expect(withDefaults({ title: 'x' }).sectionOrder).toEqual(['video', 'learn', 'checklist', 'modules', 'whatsapp', 'buttons']);
    expect(newResourceDraft().sectionOrder).toEqual(DEFAULT_SECTION_ORDER);
  });
  it('limpia repetidos y desconocidos y agrega las que falten al final', () => {
    expect(normalizeSectionOrder(['modules', 'x', 'modules', 'video'])).toEqual(['modules', 'video', 'learn', 'checklist', 'whatsapp', 'buttons']);
    expect(normalizeSectionOrder(null)).toEqual(DEFAULT_SECTION_ORDER);
  });
  it('en guías anteriores "Botones" queda pegada al "Cierre" y con su mismo interruptor', () => {
    const old = withDefaults({ sectionOrder: ['whatsapp', 'modules', 'video', 'learn', 'checklist'] as SectionId[], toggles: { whatsapp: false } as Partial<Toggles> as Toggles });
    expect(old.sectionOrder).toEqual(['whatsapp', 'buttons', 'modules', 'video', 'learn', 'checklist']);
    expect(old.toggles.buttons).toBe(false);
    expect(withDefaults({ toggles: { whatsapp: true } as Partial<Toggles> as Toggles }).toggles.buttons).toBe(true);
    expect(withDefaults({ toggles: { whatsapp: true, buttons: false } as Partial<Toggles> as Toggles }).toggles.buttons).toBe(false);
    expect(newResourceDraft().toggles.buttons).toBe(false);
  });
  it('el servidor acepta un orden válido y rechaza secciones inventadas', () => {
    const order = ['whatsapp', 'buttons', 'modules', 'checklist', 'learn', 'video'];
    expect(resourceInputSchema.parse({ ...SAMPLE_RESOURCE, sectionOrder: order }).sectionOrder).toEqual(order);
    expect(resourceInputSchema.parse({ ...SAMPLE_RESOURCE, sectionOrder: ['learn'] }).sectionOrder[0]).toBe('learn');
    expect(resourceInputSchema.safeParse({ ...SAMPLE_RESOURCE, sectionOrder: ['info'] }).success).toBe(false);
  });
});

describe('sesión local', () => {
  it('firma y verifica; rechaza manipulación y caducidad', async () => {
    const t = await signSession('a@b.com', 'secret');
    expect(await verifySession(t, 'secret')).toBe('a@b.com');
    expect(await verifySession(t, 'otro')).toBeNull();
    expect(await verifySession(t.slice(0, -2) + 'xx', 'secret')).toBeNull();
    expect(await verifySession(await signSession('a@b.com', 'secret', -10), 'secret')).toBeNull();
  });
});

describe('video por módulo', () => {
  const base = { ...newResourceDraft(), keyword: 'X', slug: 'x' };
  it('los módulos nuevos empiezan sin video', () => {
    expect(newResourceDraft().modules[0].videoUrl).toBe('');
  });
  it('guarda el enlace del video de cada módulo', () => {
    const m = { id: 'm1', title: 'Uno', body: '', tipTitle: '', tipText: '', prompts: [], videoUrl: 'https://youtu.be/dQw4w9WgXcQ' };
    const out = resourceInputSchema.parse({ ...base, modules: [m] });
    expect(out.modules[0].videoUrl).toBe('https://youtu.be/dQw4w9WgXcQ');
  });
  it('acepta módulos antiguos sin video', () => {
    const m = { id: 'm1', title: 'Uno', body: '', tipTitle: '', tipText: '', prompts: [] };
    const out = resourceInputSchema.parse({ ...base, modules: [m] });
    expect(out.modules[0].videoUrl).toBe('');
  });
});

describe('imagen y botón del video por módulo', () => {
  const base = { ...newResourceDraft(), keyword: 'X', slug: 'x' };
  it('los módulos nuevos empiezan sin imagen y con el botón apagado', () => {
    const m = newResourceDraft().modules[0];
    expect(m.videoThumb).toBeNull();
    expect(m.playBtn).toBe(false);
  });
  it('guarda imagen y botón, y rechaza imágenes con enlace no válido', () => {
    const m = { id: 'm1', title: '', body: '', tipTitle: '', tipText: '', prompts: [], videoUrl: 'https://vimeo.com/1', videoThumb: 'https://x.supabase.co/images/a.png', playBtn: true };
    const out = resourceInputSchema.parse({ ...base, modules: [m] });
    expect(out.modules[0]).toMatchObject({ videoThumb: 'https://x.supabase.co/images/a.png', playBtn: true });
    expect(() => resourceInputSchema.parse({ ...base, modules: [{ ...m, videoThumb: 'javascript:alert(1)' }] })).toThrow();
  });
});
