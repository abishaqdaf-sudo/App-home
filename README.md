# Dehagram — Social Media Web App

Starter MVP Dehagram: web app dengan autentikasi Supabase, profil, feed, upload foto/video, like, komentar, dan follow dasar.

## Stack
- Frontend: HTML, CSS, JavaScript ES modules
- Hosting: Netlify
- Backend: Supabase Auth, PostgreSQL, Storage, Row Level Security

## 1. Siapkan Supabase
1. Buat project baru di https://supabase.com/
2. Buka SQL Editor, lalu jalankan seluruh `supabase/schema.sql`.
3. Buka Project Settings → API, salin Project URL dan `anon` / publishable key.
4. Buat file `config.js` dari `config.example.js`, lalu isi URL dan anon key.
5. Authentication → URL Configuration: tambahkan URL situs Netlify ke Site URL dan Redirect URLs.
6. Authentication → Providers: aktifkan Email. Untuk uji awal, Anda dapat mengatur verifikasi email sesuai kebijakan proyek.

## 2. Jalankan lokal
Jangan membuka `index.html` langsung dengan `file://`. Jalankan server lokal, misalnya:
```bash
python -m http.server 8000
```
Lalu buka http://localhost:8000

## 3. Deploy ke Netlify
1. Pastikan `config.js` sudah dibuat dan berisi URL + anon key.
2. Upload folder proyek ke Netlify atau hubungkan repository Git.
3. Publish directory: `.` (sesuai `netlify.toml`).
4. Setelah deploy, tambahkan domain Netlify ke Supabase Auth URL Configuration.

## Keamanan penting
- Hanya gunakan Supabase anon/publishable key di frontend.
- Jangan pernah menaruh `service_role` key, password database, atau secret admin di file JavaScript publik.
- RLS di `supabase/schema.sql` wajib aktif.
- Terapkan moderasi, batas ukuran upload, kebijakan privasi, dan backup sebelum membuka layanan ke publik.

## Status fitur
- Aktif pada starter: daftar/login, profil dasar, feed publik, upload foto/video, like, komentar, follow.
- Kerangka database disiapkan: stories, messages, notifications.
- Tahap berikutnya: stories UI + expiry, chat realtime + inbox, notifikasi otomatis, pencarian/pagination, panel admin berbasis role yang aman, pelaporan dan moderasi konten.

## Catatan
Ini adalah starter MVP, belum setara dengan skala dan keamanan operasional Instagram. Uji RLS, email verification, storage, dan alur moderasi sebelum digunakan publik.
