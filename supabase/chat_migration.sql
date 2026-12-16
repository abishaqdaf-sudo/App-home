-- DEHAGRAM: CHAT PRIBADI REAL-TIME
-- Jalankan satu kali di Supabase SQL Editor setelah friends_migration.sql.
-- Pesan hanya dapat dikirim antaranggota yang sudah berteman (accepted).

-- Batasi insert pesan hanya kepada teman yang relasinya telah diterima.
drop policy if exists "messages sender insert" on public.messages;
drop policy if exists "messages accepted friends insert" on public.messages;
create policy "messages accepted friends insert"
  on public.messages for insert to authenticated
  with check (
    sender_id = auth.uid()
    and exists (
      select 1 from public.friend_requests fr
      where fr.status = 'accepted'
        and ((fr.requester_id = auth.uid() and fr.recipient_id = messages.recipient_id)
          or (fr.recipient_id = auth.uid() and fr.requester_id = messages.recipient_id))
    )
  );

-- Hanya penerima pesan yang boleh mengubah tanda baca (read_at).
drop policy if exists "messages recipient update" on public.messages;
create policy "messages recipient update"
  on public.messages for update to authenticated
  using (recipient_id = auth.uid())
  with check (recipient_id = auth.uid());

create index if not exists messages_recipient_created_idx
  on public.messages(recipient_id, created_at desc);
create index if not exists messages_sender_created_idx
  on public.messages(sender_id, created_at desc);

-- Aktifkan Realtime untuk tabel messages.
do $$
begin
  alter publication supabase_realtime add table public.messages;
exception
  when duplicate_object then null;
  when undefined_object then
    raise notice 'Publication supabase_realtime belum tersedia; aktifkan Realtime dari Dashboard > Database > Publications.';
end $$;
