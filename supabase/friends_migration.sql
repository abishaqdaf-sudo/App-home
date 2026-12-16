-- DEHAGRAM: FITUR PERtemanan (friend requests)
-- Jalankan SATU KALI di Supabase Dashboard > SQL Editor.
-- Migrasi tambahan; tidak menghapus data fitur yang sudah berjalan.

create table if not exists public.friend_requests (
  id uuid primary key default gen_random_uuid(),
  requester_id uuid not null references public.profiles(id) on delete cascade,
  recipient_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'pending'
    check (status in ('pending','accepted','rejected')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (requester_id <> recipient_id)
);

create index if not exists friend_requests_recipient_status_idx
  on public.friend_requests(recipient_id, status, created_at desc);
create index if not exists friend_requests_requester_status_idx
  on public.friend_requests(requester_id, status, created_at desc);

-- Hanya satu relasi aktif (pending/accepted) untuk sepasang anggota.
-- Permintaan yang pernah ditolak dapat diajukan kembali.
create unique index if not exists friend_requests_one_active_pair_idx
  on public.friend_requests (
    least(requester_id, recipient_id),
    greatest(requester_id, recipient_id)
  )
  where status in ('pending','accepted');

alter table public.friend_requests enable row level security;

drop policy if exists "friend requests involved can read" on public.friend_requests;
create policy "friend requests involved can read"
  on public.friend_requests for select to authenticated
  using (requester_id = auth.uid() or recipient_id = auth.uid());

drop policy if exists "members send own friend requests" on public.friend_requests;
create policy "members send own friend requests"
  on public.friend_requests for insert to authenticated
  with check (requester_id = auth.uid() and status = 'pending');

drop policy if exists "recipient responds to friend requests" on public.friend_requests;
create policy "recipient responds to friend requests"
  on public.friend_requests for update to authenticated
  using (recipient_id = auth.uid() and status = 'pending')
  with check (recipient_id = auth.uid() and status in ('accepted','rejected'));

-- Cegah perubahan identitas pengirim/penerima dan perubahan status yang tidak sah.
create or replace function public.dehagram_guard_friend_request_update()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.requester_id <> old.requester_id or new.recipient_id <> old.recipient_id then
    raise exception 'Identitas pengirim dan penerima tidak boleh diubah';
  end if;
  if old.status <> 'pending' or new.status not in ('accepted','rejected') then
    raise exception 'Status permintaan tidak valid';
  end if;
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists dehagram_guard_friend_request_update on public.friend_requests;
create trigger dehagram_guard_friend_request_update
before update on public.friend_requests
for each row execute function public.dehagram_guard_friend_request_update();

-- Perluas jenis notifikasi tanpa mengubah notifikasi yang sudah tersimpan.
alter table public.notifications
  drop constraint if exists notifications_kind_check;
alter table public.notifications
  add constraint notifications_kind_check
  check (kind in ('like','comment','follow','message','friend_request','friend_accepted'));

create or replace function public.dehagram_friend_request_notification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.notifications(recipient_id, actor_id, kind, post_id)
  values (new.recipient_id, new.requester_id, 'friend_request', null);
  return new;
end;
$$;

drop trigger if exists dehagram_friend_request_notification on public.friend_requests;
create trigger dehagram_friend_request_notification
after insert on public.friend_requests
for each row execute function public.dehagram_friend_request_notification();

create or replace function public.dehagram_friend_accepted_notification()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.status = 'pending' and new.status = 'accepted' then
    insert into public.notifications(recipient_id, actor_id, kind, post_id)
    values (new.requester_id, new.recipient_id, 'friend_accepted', null);
  end if;
  return new;
end;
$$;

drop trigger if exists dehagram_friend_accepted_notification on public.friend_requests;
create trigger dehagram_friend_accepted_notification
after update of status on public.friend_requests
for each row execute function public.dehagram_friend_accepted_notification();

do $$
begin
  alter publication supabase_realtime add table public.friend_requests;
exception when duplicate_object then null;
when undefined_object then null;
end $$;
