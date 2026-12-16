-- Dehagram: simpan Reels dan dukungan berbagi Reels ke Story.
-- Jalankan satu kali di Supabase SQL Editor.
create table if not exists public.saved_reels (
  reel_id uuid not null references public.reels(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (reel_id,user_id)
);
create index if not exists saved_reels_user_idx on public.saved_reels(user_id,created_at desc);
alter table public.saved_reels enable row level security;
drop policy if exists "saved reels read own" on public.saved_reels;
create policy "saved reels read own" on public.saved_reels for select to authenticated using(user_id=auth.uid());
drop policy if exists "saved reels insert own" on public.saved_reels;
create policy "saved reels insert own" on public.saved_reels for insert to authenticated with check(user_id=auth.uid());
drop policy if exists "saved reels delete own" on public.saved_reels;
create policy "saved reels delete own" on public.saved_reels for delete to authenticated using(user_id=auth.uid());
