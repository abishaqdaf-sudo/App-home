-- DEHAGRAM: ONLINE/OFFLINE DAN SEDANG MENGETIK
-- Jalankan satu kali di Supabase SQL Editor sebelum deploy versi ini.
-- Tidak membuat tabel baru dan tidak mengubah data pesan.

-- Presence: hanya pengguna yang sudah login dapat melihat dan mengirim status online.
drop policy if exists "Dehagram presence read" on realtime.messages;
create policy "Dehagram presence read"
  on realtime.messages for select to authenticated
  using (realtime.topic() = 'dehagram-presence');

drop policy if exists "Dehagram presence publish" on realtime.messages;
create policy "Dehagram presence publish"
  on realtime.messages for insert to authenticated
  with check (realtime.topic() = 'dehagram-presence');

-- Typing: hanya dua akun yang berteman (accepted) dalam topik chat tersebut
-- yang boleh membaca atau mengirim indikator mengetik.
drop policy if exists "Dehagram friend typing read" on realtime.messages;
create policy "Dehagram friend typing read"
  on realtime.messages for select to authenticated
  using (
    split_part(realtime.topic(), ':', 1) = 'dehagram-typing'
    and auth.uid()::text in (
      split_part(realtime.topic(), ':', 2),
      split_part(realtime.topic(), ':', 3)
    )
    and exists (
      select 1 from public.friend_requests fr
      where fr.status = 'accepted'
        and (
          (fr.requester_id = split_part(realtime.topic(), ':', 2)::uuid
            and fr.recipient_id = split_part(realtime.topic(), ':', 3)::uuid)
          or
          (fr.recipient_id = split_part(realtime.topic(), ':', 2)::uuid
            and fr.requester_id = split_part(realtime.topic(), ':', 3)::uuid)
        )
    )
  );

drop policy if exists "Dehagram friend typing publish" on realtime.messages;
create policy "Dehagram friend typing publish"
  on realtime.messages for insert to authenticated
  with check (
    split_part(realtime.topic(), ':', 1) = 'dehagram-typing'
    and auth.uid()::text in (
      split_part(realtime.topic(), ':', 2),
      split_part(realtime.topic(), ':', 3)
    )
    and exists (
      select 1 from public.friend_requests fr
      where fr.status = 'accepted'
        and (
          (fr.requester_id = split_part(realtime.topic(), ':', 2)::uuid
            and fr.recipient_id = split_part(realtime.topic(), ':', 3)::uuid)
          or
          (fr.recipient_id = split_part(realtime.topic(), ':', 2)::uuid
            and fr.requester_id = split_part(realtime.topic(), ':', 3)::uuid)
        )
    )
  );
