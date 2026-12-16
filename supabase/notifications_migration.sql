-- DEHAGRAM: MIGRASI NOTIFIKASI AKTIVITAS
-- Jalankan SATU KALI di Supabase Dashboard > SQL Editor.
-- Aman dijalankan tanpa menghapus data notifikasi atau postingan yang ada.

create index if not exists notifications_recipient_created_idx
  on public.notifications(recipient_id, created_at desc);

create or replace function public.dehagram_notify_like()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare post_owner uuid;
begin
  select user_id into post_owner from public.posts where id = new.post_id;
  if post_owner is not null and post_owner <> new.user_id then
    insert into public.notifications(recipient_id, actor_id, kind, post_id)
    values (post_owner, new.user_id, 'like', new.post_id);
  end if;
  return new;
end;
$$;

drop trigger if exists dehagram_like_notification on public.likes;
create trigger dehagram_like_notification
after insert on public.likes
for each row execute function public.dehagram_notify_like();

create or replace function public.dehagram_notify_comment()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare post_owner uuid;
begin
  select user_id into post_owner from public.posts where id = new.post_id;
  if post_owner is not null and post_owner <> new.user_id then
    insert into public.notifications(recipient_id, actor_id, kind, post_id)
    values (post_owner, new.user_id, 'comment', new.post_id);
  end if;
  return new;
end;
$$;

drop trigger if exists dehagram_comment_notification on public.comments;
create trigger dehagram_comment_notification
after insert on public.comments
for each row execute function public.dehagram_notify_comment();

create or replace function public.dehagram_notify_follow()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.follower_id <> new.following_id then
    insert into public.notifications(recipient_id, actor_id, kind, post_id)
    values (new.following_id, new.follower_id, 'follow', null);
  end if;
  return new;
end;
$$;

drop trigger if exists dehagram_follow_notification on public.follows;
create trigger dehagram_follow_notification
after insert on public.follows
for each row execute function public.dehagram_notify_follow();

-- Pastikan pengguna hanya dapat membaca dan menandai notifikasi miliknya.
alter table public.notifications enable row level security;
drop policy if exists "notifications recipient read" on public.notifications;
create policy "notifications recipient read" on public.notifications
  for select to authenticated using (recipient_id = auth.uid());
drop policy if exists "notifications recipient update" on public.notifications;
create policy "notifications recipient update" on public.notifications
  for update to authenticated using (recipient_id = auth.uid())
  with check (recipient_id = auth.uid());

-- Aktifkan Realtime untuk tabel notifications agar badge dapat diperbarui langsung.
do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception when duplicate_object then null;
when undefined_object then null;
end $$;
