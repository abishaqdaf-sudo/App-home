# Dehagram — Social Media Web App

Starter MVP Dehagram yang terhubung ke Supabase.

## Isi fitur yang sudah tersedia
- Daftar dan login dengan Supabase Auth
- Profil anggota dasar
- Feed postingan publik
- Upload foto/video ke Supabase Storage
- Like, komentar, dan follow dasar

Stories, chat real-time, notifikasi otomatis, dan panel admin masih tahap pengembangan; tabel databasenya sudah disiapkan.

## Deploy ke Cloudflare Pages
1. Ekstrak ZIP.
2. Salin **isi folder `App-home-dehagram`** ke root branch GitHub `dehagram` (sejajar dengan `index.html`), atau atur Root directory Cloudflare Pages ke `App-home-dehagram`.
3. Build command: kosongkan / None.
4. Build output directory: `.` jika `index.html` ada di root yang dipilih.
5. Commit dan push ke branch `dehagram`, bukan `main`.

## Supabase
- Konfigurasi frontend tersedia di `config.js`.
- SQL schema ada di `supabase/schema.sql` (sudah dijalankan pada proyek Supabase menurut konfirmasi pengguna).
- Di Supabase → Authentication → URL Configuration, atur Site URL menjadi:
  `https://dehagram.darul-hikam.pages.dev`
- Tambahkan Redirect URL:
  `https://dehagram.darul-hikam.pages.dev/**`

Jika pengaturan email confirmation aktif, pengguna perlu membuka email verifikasi sebelum login.

## Keamanan
- `config.js` memakai anon/public key yang memang boleh berada di frontend.
- Jangan pernah memasukkan `service_role` key atau password database ke file frontend.
- Row Level Security (RLS) harus tetap aktif.
- Sebelum membuka aplikasi untuk publik, lakukan pengujian RLS, verifikasi email, moderasi, pelaporan konten, dan backup.

## Catatan
Ini adalah MVP awal, belum setara dengan skala dan keamanan operasional Instagram. Tabel stories, messages, dan notifications tersedia, tetapi antarmuka/otomasi fitur tersebut belum selesai.


## Mengaktifkan Notifikasi
1. Buka Supabase Dashboard > SQL Editor.
2. Buka file `supabase/notifications_migration.sql`, salin seluruh isinya, lalu jalankan satu kali.
3. Unggah isi folder proyek ini ke branch GitHub `dehagram` dan tunggu Cloudflare Pages selesai deploy.
4. Uji dengan dua akun: akun kedua menyukai atau mengomentari postingan akun pertama, atau mengikuti akun pertama. Notifikasi tidak dibuat untuk aktivitas pada postingan sendiri.

Migrasi ini menambahkan trigger database untuk suka, komentar, dan mengikuti. Tidak menghapus postingan, komentar, akun, atau data lama.
