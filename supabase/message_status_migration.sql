-- DEHAGRAM: STATUS PESAN & NOTIFIKASI PESAN BARU
-- Jalankan satu kali di Supabase SQL Editor setelah chat_migration.sql.
-- Tidak menghapus pesan atau notifikasi yang sudah ada.

alter table public.messages
  add column if not exists delivered_at timestamptz;

create index if not exists messages_unread_recipient_idx
  on public.messages(recipient_id, read_at)
  where read_at is null;

-- Notifikasi pesan baru untuk penerima.
create or replace function public.dehagram_notify_message()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if new.sender_id <> new.recipient_id then
    insert into public.notifications(recipient_id, actor_id, kind, post_id)
    values (new.recipient_id, new.sender_id, 'message', null);
  end if;
  return new;
end;
$$;

drop trigger if exists dehagram_message_notification on public.messages;
create trigger dehagram_message_notification
after insert on public.messages
for each row execute function public.dehagram_notify_message();

-- Pastikan pembaruan status pesan hanya dapat dilakukan oleh penerima.
drop policy if exists "messages recipient update" on public.messages;
create policy "messages recipient update"
  on public.messages for update to authenticated
  using (recipient_id = auth.uid())
  with check (recipient_id = auth.uid());

-- Realtime untuk perubahan status dan pesan baru.
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception when duplicate_object then null;
when undefined_object then null;
end $$;
