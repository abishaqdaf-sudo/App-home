-- Jalankan di Supabase SQL Editor.
alter table public.posts add column if not exists edited_at timestamptz;
-- Policy update/delete milik sendiri sudah ada di schema.sql.
