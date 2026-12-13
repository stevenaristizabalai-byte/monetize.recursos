import 'server-only';
import { randomUUID } from 'node:crypto';
import { withDefaults, type Resource, type ResourceInput } from '../resource';
import { STORAGE_BUCKET } from '../env';
import { supabasePublic, supabaseSession } from '../supabase/server';
import { ALLOWED_IMAGE_TYPES, DuplicateError, ORPHAN_GRACE_MS, type ResourceRepo } from './types';

type Row = {
  id: string;
  keyword: string;
  slug: string;
  title: string;
  description: string | null;
  eyebrow: string | null;
  duration: string | null;
  level: string | null;
  video_url: string | null;
  video_thumb: string | null;
  learn_title: string | null;
  learn: Resource['learn'] | null;
  checklist_title: string | null;
  checklist: Resource['checklist'] | null;
  modules: Resource['modules'] | null;
  con_title: string | null;
  con_text: string | null;
  fix_title: string | null;
  fix_text: string | null;
  cta_title: string | null;
  cta_text: string | null;
  cta_kicker: string | null;
  cta_image: string | null;
  cta_video_url: string | null;
  wa_text: string | null;
  wa_url: string | null;
  community_text: string | null;
  community_url: string | null;
  join_text: string | null;
  join_url: string | null;
  download_title: string | null;
  download_text: string | null;
  download_btn_text: string | null;
  download_url: string | null;
  footer_text: string | null;
  toggles: Partial<Resource['toggles']> | null;
  created_at: string;
  updated_at: string;
};

const s = (v: string | null | undefined) => v ?? '';

function fromRow(r: Row): Resource {
  return withDefaults({
    id: r.id,
    keyword: r.keyword,
    slug: r.slug,
    title: r.title,
    description: s(r.description),
    eyebrow: s(r.eyebrow),
    duration: s(r.duration),
    level: s(r.level),
    videoUrl: s(r.video_url),
    videoThumb: r.video_thumb || null,
    learnTitle: s(r.learn_title),
    learn: r.learn ?? [],
    checklistTitle: s(r.checklist_title),
    checklist: r.checklist ?? [],
    modules: r.modules ?? [],
    conTitle: s(r.con_title),
    conText: s(r.con_text),
    fixTitle: s(r.fix_title),
    fixText: s(r.fix_text),
    ctaTitle: s(r.cta_title),
    ctaText: s(r.cta_text),
    ctaKicker: s(r.cta_kicker),
    ctaImage: r.cta_image, // null = mascota, '' = sin imagen
    ctaVideoUrl: s(r.cta_video_url),
    waText: s(r.wa_text),
    waUrl: s(r.wa_url),
    communityText: s(r.community_text),
    communityUrl: s(r.community_url),
    joinText: s(r.join_text),
    joinUrl: s(r.join_url),
    downloadTitle: r.download_title ?? withDefaults({}).downloadTitle,
    downloadText: r.download_text ?? withDefaults({}).downloadText,
    downloadBtnText: r.download_btn_text ?? withDefaults({}).downloadBtnText,
    downloadUrl: s(r.download_url),
    footerText: s(r.footer_text),
    toggles: { ...withDefaults({}).toggles, ...(r.toggles ?? {}) },
    createdAt: r.created_at,
    updatedAt: r.updated_at,
  }) as Resource;
}

function toRow(i: ResourceInput): Omit<Row, 'id' | 'created_at' | 'updated_at'> {
  return {
    keyword: i.keyword,
    slug: i.slug,
    title: i.title,
    description: i.description,
    eyebrow: i.eyebrow,
    duration: i.duration,
    level: i.level,
    video_url: i.videoUrl,
    video_thumb: i.videoThumb,
    learn_title: i.learnTitle,
    learn: i.learn,
    checklist_title: i.checklistTitle,
    checklist: i.checklist,
    modules: i.modules,
    con_title: i.conTitle,
    con_text: i.conText,
    fix_title: i.fixTitle,
    fix_text: i.fixText,
    cta_title: i.ctaTitle,
    cta_text: i.ctaText,
    cta_kicker: i.ctaKicker,
    cta_image: i.ctaImage,
    cta_video_url: i.ctaVideoUrl,
    wa_text: i.waText,
    wa_url: i.waUrl,
    community_text: i.communityText,
    community_url: i.communityUrl,
    join_text: i.joinText,
    join_url: i.joinUrl,
    download_title: i.downloadTitle,
    download_text: i.downloadText,
    download_btn_text: i.downloadBtnText,
    download_url: i.downloadUrl,
    footer_text: i.footerText,
    toggles: i.toggles,
  };
}

/** Traduce violaciones de UNIQUE (23505) a un error de campo. */
function rethrow(e: { code?: string; message?: string; details?: string } | null): never {
  if (e?.code === '23505') {
    const msg = `${e.message ?? ''} ${e.details ?? ''}`;
    throw new DuplicateError(msg.includes('slug') ? 'slug' : 'keyword');
  }
  throw new Error(e?.message || 'Error de base de datos');
}

export const supabaseRepo: ResourceRepo = {
  async list() {
    const db = await supabaseSession();
    const { data, error } = await db.from('resources').select('*').order('updated_at', { ascending: false });
    if (error) rethrow(error);
    return (data as Row[]).map(fromRow);
  },
  async get(id) {
    const db = await supabaseSession();
    const { data, error } = await db.from('resources').select('*').eq('id', id).maybeSingle();
    if (error) rethrow(error);
    return data ? fromRow(data as Row) : null;
  },
  async getBySlug(slug) {
    const { data, error } = await supabasePublic().from('resources').select('*').eq('slug', slug).maybeSingle();
    if (error) rethrow(error);
    return data ? fromRow(data as Row) : null;
  },
  async create(input) {
    const db = await supabaseSession();
    const { data, error } = await db.from('resources').insert(toRow(input)).select('*').single();
    if (error) rethrow(error);
    return fromRow(data as Row);
  },
  async update(id, input) {
    const db = await supabaseSession();
    const { data, error } = await db.from('resources').update(toRow(input)).eq('id', id).select('*').single();
    if (error) rethrow(error);
    return fromRow(data as Row);
  },
  async remove(id) {
    const db = await supabaseSession();
    const { data, error } = await db.from('resources').delete().eq('id', id).select('*').maybeSingle();
    if (error) rethrow(error);
    return data ? fromRow(data as Row) : null;
  },
  async uploadImage(file) {
    const db = await supabaseSession();
    const ext = ALLOWED_IMAGE_TYPES[file.type];
    const key = `images/${new Date().toISOString().slice(0, 7)}/${randomUUID()}.${ext}`;
    const { error } = await db.storage
      .from(STORAGE_BUCKET)
      .upload(key, file, { contentType: file.type, cacheControl: '31536000', upsert: false });
    if (error) throw new Error(error.message);
    return db.storage.from(STORAGE_BUCKET).getPublicUrl(key).data.publicUrl;
  },
  async cleanImages(released = []) {
    const db = await supabaseSession();
    const bucket = db.storage.from(STORAGE_BUCKET);
    const used = JSON.stringify(await supabaseRepo.list());
    const releasedKeys = new Set(released.map((u) => u.match(/images\/[^?#]+/)?.[0]).filter(Boolean));
    const { data: folders, error } = await bucket.list('images', { limit: 1000 });
    if (error) throw new Error(error.message);
    const doomed: string[] = [];
    for (const folder of folders ?? []) {
      if (folder.id) continue; // solo carpetas (una por mes)
      const { data: files, error: e2 } = await bucket.list(`images/${folder.name}`, { limit: 1000 });
      if (e2) throw new Error(e2.message);
      for (const f of files ?? []) {
        if (!f.id) continue;
        const key = `images/${folder.name}/${f.name}`;
        if (used.includes(key)) continue;
        const old = Date.now() - Date.parse(f.created_at ?? '') > ORPHAN_GRACE_MS;
        if (old || releasedKeys.has(key)) doomed.push(key);
      }
    }
    if (doomed.length) {
      const { error: e3 } = await bucket.remove(doomed);
      if (e3) throw new Error(e3.message);
    }
    return doomed.length;
  },
};
