-- Couple 5.1: fotos do diário do bebé. Corre tudo de uma vez no SQL Editor do projeto do Couple.
-- Bucket privado: cada casa só vê, junta e apaga as fotos da sua pasta (<household_id>/...).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('bebe', 'bebe', false, 3145728, array['image/jpeg'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "bebe_select" on storage.objects;
drop policy if exists "bebe_insert" on storage.objects;
drop policy if exists "bebe_delete" on storage.objects;
create policy "bebe_select" on storage.objects for select to authenticated
  using (bucket_id = 'bebe' and (storage.foldername(name))[1] = (select public.my_household())::text);
create policy "bebe_insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'bebe' and (storage.foldername(name))[1] = (select public.my_household())::text);
create policy "bebe_delete" on storage.objects for delete to authenticated
  using (bucket_id = 'bebe' and (storage.foldername(name))[1] = (select public.my_household())::text);
