-- Dehagram Live: virtual appreciation gifts (no money, wallet, or payment processing)
create table if not exists public.live_gifts (
  id uuid primary key default gen_random_uuid(),
  stream_id uuid not null references public.live_streams(id) on delete cascade,
  sender_id uuid not null references auth.users(id) on delete cascade,
  emoji text not null check (emoji in ('🌹','⭐','💚')),
  label text not null check (label in ('Mawar','Bintang','Hati')),
  created_at timestamptz not null default now()
);
create index if not exists live_gifts_stream_created_idx on public.live_gifts(stream_id,created_at);
alter table public.live_gifts enable row level security;
drop policy if exists "Authenticated users can read live gifts" on public.live_gifts;
create policy "Authenticated users can read live gifts" on public.live_gifts
  for select to authenticated using (true);
drop policy if exists "Users can send gifts to live streams" on public.live_gifts;
create policy "Users can send gifts to live streams" on public.live_gifts
  for insert to authenticated with check (
    auth.uid() = sender_id and exists (
      select 1 from public.live_streams s where s.id = stream_id and s.status = 'live'
    )
  );
do $$ begin
  alter publication supabase_realtime add table public.live_gifts;
exception when duplicate_object then null; when undefined_object then null; end $$;
