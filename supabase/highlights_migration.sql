-- DEHAGRAM: HIGHLIGHT STORY
-- Jalankan satu kali di Supabase SQL Editor setelah stories_migration.sql.
create table if not exists public.story_highlights (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  title text not null check (char_length(title) between 1 and 30),
  cover_url text,
  created_at timestamptz not null default now(),
  unique(user_id,title)
);
create index if not exists story_highlights_user_idx on public.story_highlights(user_id,created_at);
alter table public.story_highlights enable row level security;

drop policy if exists "owners manage own highlights" on public.story_highlights;
create policy "owners manage own highlights" on public.story_highlights
for all to authenticated using (user_id=auth.uid()) with check (user_id=auth.uid());

create table if not exists public.story_highlight_items (
  id uuid primary key default gen_random_uuid(),
  highlight_id uuid not null references public.story_highlights(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  source_story_id uuid references public.stories(id) on delete set null,
  media_url text not null,
  media_type text not null check (media_type in ('image','video')),
  caption text,
  created_at timestamptz not null default now(),
  unique(highlight_id,source_story_id)
);
create index if not exists story_highlight_items_order_idx on public.story_highlight_items(highlight_id,created_at);
alter table public.story_highlight_items enable row level security;

drop policy if exists "owners manage own highlight items" on public.story_highlight_items;
create policy "owners manage own highlight items" on public.story_highlight_items
for all to authenticated using (
  user_id=auth.uid() and exists(select 1 from public.story_highlights h where h.id=highlight_id and h.user_id=auth.uid())
) with check (
  user_id=auth.uid() and exists(select 1 from public.story_highlights h where h.id=highlight_id and h.user_id=auth.uid())
);
