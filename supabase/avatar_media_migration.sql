-- DEHAGRAM: bucket foto profil
-- Jalankan sekali di Supabase Dashboard > SQL Editor.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatar-media', 'avatar-media', true, 5242880, array['image/jpeg','image/png','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg','image/png','image/webp'];

drop policy if exists "avatar media public read" on storage.objects;
create policy "avatar media public read" on storage.objects
for select to public using (bucket_id = 'avatar-media');

drop policy if exists "avatar media upload own folder" on storage.objects;
create policy "avatar media upload own folder" on storage.objects
for insert to authenticated
with check (bucket_id = 'avatar-media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "avatar media delete own folder" on storage.objects;
create policy "avatar media delete own folder" on storage.objects
for delete to authenticated
using (bucket_id = 'avatar-media' and (storage.foldername(name))[1] = auth.uid()::text);
