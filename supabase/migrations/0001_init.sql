-- Monetize Resources — esquema inicial
-- Ejecuta este archivo en Supabase → SQL Editor (o con `supabase db push`).

create extension if not exists pgcrypto;

-- Administradores con permiso de escritura (no hay registro público).
create table if not exists public.app_admins (
  email text primary key check (email = lower(email))
);

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1 from public.app_admins where email = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;

create table if not exists public.resources (
  id uuid primary key default gen_random_uuid(),
  keyword text not null unique check (keyword ~ '^[A-Z0-9_-]{1,40}$'),   -- MAYÚSCULAS, sin espacios
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) <= 80),
  title text not null default '',
  description text,
  eyebrow text default 'Guía práctica',
  duration text,
  level text,
  video_url text,
  video_thumb text,
  learn_title text default 'Lo que aprenderás',
  learn jsonb not null default '[]',          -- [{id, text}]
  checklist_title text,
  checklist jsonb not null default '[]',      -- [{id, text, detail}]
  modules jsonb not null default '[]',        -- [{id, title, body, tipTitle, tipText, prompts:[{id, intro, title, body}]}]
  con_title text, con_text text,
  fix_title text, fix_text text,
  cta_title text, cta_text text, cta_kicker text,
  cta_image text,                             -- null = mascota, '' = sin imagen, URL = imagen propia
  cta_video_url text,
  wa_text text, wa_url text,
  community_text text, community_url text,
  join_text text default 'Unirme', join_url text,
  footer_text text,
  toggles jsonb not null default '{}',        -- {video, playBtn, learn, checklist, modules, con, fix, whatsapp, waBtn, community, ctaPlay, joinBtn}
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists resources_updated_at_idx on public.resources (updated_at desc);

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists resources_touch on public.resources;
create trigger resources_touch before update on public.resources
for each row execute function public.touch_updated_at();

-- RLS: lectura pública; escritura solo para administradores.
alter table public.resources enable row level security;
alter table public.app_admins enable row level security;

drop policy if exists "resources_public_read" on public.resources;
create policy "resources_public_read" on public.resources for select using (true);

drop policy if exists "resources_admin_insert" on public.resources;
create policy "resources_admin_insert" on public.resources for insert with check (public.is_admin());

drop policy if exists "resources_admin_update" on public.resources;
create policy "resources_admin_update" on public.resources for update using (public.is_admin()) with check (public.is_admin());

drop policy if exists "resources_admin_delete" on public.resources;
create policy "resources_admin_delete" on public.resources for delete using (public.is_admin());

-- app_admins no tiene políticas: nadie la lee ni la modifica desde la API.

-- Storage: bucket público para miniaturas e imágenes de cierre.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resource-media', 'resource-media', true, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'image/gif'])
on conflict (id) do nothing;

drop policy if exists "resource_media_admin_insert" on storage.objects;
create policy "resource_media_admin_insert" on storage.objects for insert
  with check (bucket_id = 'resource-media' and public.is_admin());

drop policy if exists "resource_media_admin_update" on storage.objects;
create policy "resource_media_admin_update" on storage.objects for update
  using (bucket_id = 'resource-media' and public.is_admin());

drop policy if exists "resource_media_admin_delete" on storage.objects;
create policy "resource_media_admin_delete" on storage.objects for delete
  using (bucket_id = 'resource-media' and public.is_admin());

-- ⚠️ Cambia este correo por el tuyo (debe coincidir con ADMIN_EMAIL):
-- insert into public.app_admins (email) values ('tucorreo@dominio.com');

-- Permisos de tabla (los proyectos nuevos de Supabase no los conceden automáticamente).
-- RLS sigue decidiendo qué filas se pueden leer o escribir.
grant usage on schema public to anon, authenticated;
grant select on public.resources to anon, authenticated;
grant insert, update, delete on public.resources to authenticated;
grant execute on function public.is_admin() to anon, authenticated;
