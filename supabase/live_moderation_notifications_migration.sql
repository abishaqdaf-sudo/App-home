-- DEHAGRAM LIVE: moderator komentar dan notifikasi saat akun yang diikuti mulai Live
-- Jalankan sekali di Supabase Dashboard > SQL Editor.

-- Notifikasi Live menghubungkan pemberitahuan ke siaran terkait.
alter table public.notifications add column if not exists live_stream_id uuid references public.live_streams(id) on delete cascade;
alter table public.notifications drop constraint if exists notifications_kind_check;
alter table public.notifications add constraint notifications_kind_check
  check (kind in ('like','comment','follow','message','friend_request','friend_accepted','story_reply','story_reaction','live_start'));

-- Daftar moderator untuk setiap siaran.
create table if not exists public.live_moderators (
  id uuid primary key default gen_random_uuid(),
  stream_id uuid not null references public.live_streams(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  granted_by uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique(stream_id,user_id)
);
create index if not exists live_moderators_stream_idx on public.live_moderators(stream_id);
alter table public.live_moderators enable row level security;
drop policy if exists "Live moderators visible to signed in" on public.live_moderators;
create policy "Live moderators visible to signed in" on public.live_moderators
  for select to authenticated using (true);
drop policy if exists "Host appoints live moderators" on public.live_moderators;
create policy "Host appoints live moderators" on public.live_moderators
  for insert to authenticated with check (
    auth.uid() = granted_by and exists (
      select 1 from public.live_streams s where s.id = stream_id and s.host_id = auth.uid() and s.status = 'live'
    )
  );
drop policy if exists "Host removes live moderators" on public.live_moderators;
create policy "Host removes live moderators" on public.live_moderators
  for delete to authenticated using (exists (
    select 1 from public.live_streams s where s.id = stream_id and s.host_id = auth.uid()
  ));

-- Host dan moderator dapat menghapus komentar yang melanggar aturan.
drop policy if exists "Host or moderator deletes live comments" on public.live_comments;
create policy "Host or moderator deletes live comments" on public.live_comments
  for delete to authenticated using (
    exists (select 1 from public.live_streams s where s.id = stream_id and s.host_id = auth.uid())
    or exists (select 1 from public.live_moderators m where m.stream_id = live_comments.stream_id and m.user_id = auth.uid())
  );

-- Tambahkan tabel notifikasi ke Realtime bila belum terdaftar.
do $$ begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null; when undefined_object then null; end $$;

-- Kirim notifikasi Live dari database (melewati RLS secara aman melalui trigger).
create or replace function public.dehagram_notify_followers_live()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications(recipient_id,actor_id,kind,live_stream_id)
  select f.follower_id,new.host_id,'live_start',new.id
  from public.follows f
  where f.following_id = new.host_id
    and f.follower_id <> new.host_id;
  return new;
end;
$$;
drop trigger if exists dehagram_live_start_notification on public.live_streams;
create trigger dehagram_live_start_notification
  after insert on public.live_streams
  for each row execute function public.dehagram_notify_followers_live();
