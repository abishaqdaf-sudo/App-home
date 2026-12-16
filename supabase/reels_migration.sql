-- Dehagram Reels migration. Jalankan satu kali di Supabase SQL Editor.
create table if not exists public.reels (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  video_url text not null,
  caption text not null default '',
  created_at timestamptz not null default now()
);
create table if not exists public.reel_likes (
  reel_id uuid not null references public.reels(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key(reel_id,user_id)
);
create table if not exists public.reel_comments (
  id uuid primary key default gen_random_uuid(),
  reel_id uuid not null references public.reels(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  body text not null check(char_length(body) between 1 and 1000),
  created_at timestamptz not null default now()
);
create table if not exists public.reel_views (
  reel_id uuid not null references public.reels(id) on delete cascade,
  viewer_id uuid not null references public.profiles(id) on delete cascade,
  viewed_at timestamptz not null default now(),
  primary key(reel_id,viewer_id)
);
create index if not exists reels_created_idx on public.reels(created_at desc);
create index if not exists reel_comments_reel_idx on public.reel_comments(reel_id,created_at);
alter table public.reels enable row level security;
alter table public.reel_likes enable row level security;
alter table public.reel_comments enable row level security;
alter table public.reel_views enable row level security;
drop policy if exists "reels read authenticated" on public.reels;
create policy "reels read authenticated" on public.reels for select to authenticated using(true);
drop policy if exists "reels insert own" on public.reels;
create policy "reels insert own" on public.reels for insert to authenticated with check(user_id=auth.uid());
drop policy if exists "reels delete own" on public.reels;
create policy "reels delete own" on public.reels for delete to authenticated using(user_id=auth.uid());
drop policy if exists "reel likes read" on public.reel_likes;
create policy "reel likes read" on public.reel_likes for select to authenticated using(true);
drop policy if exists "reel likes insert own" on public.reel_likes;
create policy "reel likes insert own" on public.reel_likes for insert to authenticated with check(user_id=auth.uid());
drop policy if exists "reel likes delete own" on public.reel_likes;
create policy "reel likes delete own" on public.reel_likes for delete to authenticated using(user_id=auth.uid());
drop policy if exists "reel comments read" on public.reel_comments;
create policy "reel comments read" on public.reel_comments for select to authenticated using(true);
drop policy if exists "reel comments insert own" on public.reel_comments;
create policy "reel comments insert own" on public.reel_comments for insert to authenticated with check(user_id=auth.uid());
drop policy if exists "reel comments delete own" on public.reel_comments;
create policy "reel comments delete own" on public.reel_comments for delete to authenticated using(user_id=auth.uid());
drop policy if exists "reel views read" on public.reel_views;
create policy "reel views read" on public.reel_views for select to authenticated using(true);
drop policy if exists "reel views insert own" on public.reel_views;
create policy "reel views insert own" on public.reel_views for insert to authenticated with check(viewer_id=auth.uid());
drop policy if exists "reel views update own" on public.reel_views;
create policy "reel views update own" on public.reel_views for update to authenticated using(viewer_id=auth.uid()) with check(viewer_id=auth.uid());
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('reel-media','reel-media',true,104857600,array['video/mp4','video/webm','video/quicktime'])
on conflict(id) do update set file_size_limit=excluded.file_size_limit,allowed_mime_types=excluded.allowed_mime_types;
drop policy if exists "reel media public read" on storage.objects;
create policy "reel media public read" on storage.objects for select to public using(bucket_id='reel-media');
drop policy if exists "reel media upload own folder" on storage.objects;
create policy "reel media upload own folder" on storage.objects for insert to authenticated with check(bucket_id='reel-media' and (storage.foldername(name))[1]=auth.uid()::text);
drop policy if exists "reel media delete own folder" on storage.objects;
create policy "reel media delete own folder" on storage.objects for delete to authenticated using(bucket_id='reel-media' and (storage.foldername(name))[1]=auth.uid()::text);
