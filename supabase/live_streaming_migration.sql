-- Dehagram Live Streaming (WebRTC mesh beta; recommended max 4 viewers per host)
create table if not exists public.live_streams (
  id uuid primary key default gen_random_uuid(),
  host_id uuid not null references auth.users(id) on delete cascade,
  title text not null default 'Siaran langsung',
  status text not null default 'live' check (status in ('live','ended')),
  started_at timestamptz not null default now(),
  ended_at timestamptz
);
create index if not exists live_streams_status_started_idx on public.live_streams(status, started_at desc);
alter table public.live_streams enable row level security;
drop policy if exists "Authenticated users can view live streams" on public.live_streams;
create policy "Authenticated users can view live streams" on public.live_streams for select to authenticated using (true);
drop policy if exists "Users can start own live stream" on public.live_streams;
create policy "Users can start own live stream" on public.live_streams for insert to authenticated with check (auth.uid() = host_id);
drop policy if exists "Hosts can update own live stream" on public.live_streams;
create policy "Hosts can update own live stream" on public.live_streams for update to authenticated using (auth.uid() = host_id) with check (auth.uid() = host_id);

create table if not exists public.live_comments (
  id uuid primary key default gen_random_uuid(),
  stream_id uuid not null references public.live_streams(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  body text not null check (char_length(body) between 1 and 500),
  created_at timestamptz not null default now()
);
create index if not exists live_comments_stream_created_idx on public.live_comments(stream_id, created_at);
alter table public.live_comments enable row level security;
drop policy if exists "Authenticated users can read live comments" on public.live_comments;
create policy "Authenticated users can read live comments" on public.live_comments for select to authenticated using (true);
drop policy if exists "Authenticated users can comment on live" on public.live_comments;
create policy "Authenticated users can comment on live" on public.live_comments for insert to authenticated with check (auth.uid() = user_id and exists(select 1 from public.live_streams s where s.id = stream_id and s.status = 'live'));

do $$ begin
  alter publication supabase_realtime add table public.live_comments;
exception when duplicate_object then null; when undefined_object then null; end $$;
