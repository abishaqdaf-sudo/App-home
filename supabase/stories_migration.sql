-- DEHAGRAM STORIES: foto/video, masa tayang 24 jam, dan daftar penonton.
-- Jalankan satu kali di Supabase Dashboard > SQL Editor. Aman dijalankan ulang.

alter table public.stories add column if not exists media_type text not null default 'image';
alter table public.stories add column if not exists caption text not null default '';
alter table public.stories drop constraint if exists stories_media_type_check;
alter table public.stories add constraint stories_media_type_check check (media_type in ('image','video'));

create table if not exists public.story_views (
  story_id uuid not null references public.stories(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key (story_id, viewer_id)
);
create index if not exists story_views_story_idx on public.story_views(story_id, viewed_at desc);
alter table public.story_views enable row level security;

drop policy if exists "story views insert own" on public.story_views;
create policy "story views insert own" on public.story_views for insert to authenticated
with check (viewer_id = auth.uid() and exists (select 1 from public.stories s where s.id = story_id and s.user_id <> auth.uid() and s.expires_at > now()));
drop policy if exists "story views update own" on public.story_views;
create policy "story views update own" on public.story_views for update to authenticated
using (viewer_id = auth.uid()) with check (viewer_id = auth.uid());
drop policy if exists "story views visible to viewer or owner" on public.story_views;
create policy "story views visible to viewer or owner" on public.story_views for select to authenticated
using (viewer_id = auth.uid() or exists (select 1 from public.stories s where s.id = story_id and s.user_id = auth.uid()));

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('story-media','story-media',true,31457280,array['image/jpeg','image/png','image/webp','image/gif','video/mp4','video/webm'])
on conflict (id) do update set public = true, file_size_limit = 31457280, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "story media public read" on storage.objects;
create policy "story media public read" on storage.objects for select to public using (bucket_id = 'story-media');
drop policy if exists "story media upload own folder" on storage.objects;
create policy "story media upload own folder" on storage.objects for insert to authenticated
with check (bucket_id = 'story-media' and (storage.foldername(name))[1] = auth.uid()::text);
drop policy if exists "story media delete own folder" on storage.objects;
create policy "story media delete own folder" on storage.objects for delete to authenticated
using (bucket_id = 'story-media' and (storage.foldername(name))[1] = auth.uid()::text);
