-- Permite al administrador listar las imágenes del bucket, para borrar las que ya
-- no usa ningún recurso (al eliminar un recurso o reemplazar una imagen).
drop policy if exists "resource_media_admin_select" on storage.objects;
create policy "resource_media_admin_select" on storage.objects for select
  using (bucket_id = 'resource-media' and public.is_admin());
