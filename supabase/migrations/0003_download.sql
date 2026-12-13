-- Sección "Descargar guía": botón que lleva a un archivo (p. ej. Google Drive).
-- El enlace no se muestra en la página pública: el botón apunta a /<slug>/descargar,
-- que redirige al enlace guardado aquí. El interruptor vive en toggles.download.
-- Columnas nulas = valores por defecto de la app (ver src/lib/resource.ts).
alter table public.resources
  add column if not exists download_title text,
  add column if not exists download_text text,
  add column if not exists download_btn_text text,
  add column if not exists download_url text;
