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


## Fitur Pertemanan
1. Jalankan `supabase/friends_migration.sql` satu kali di Supabase Dashboard → SQL Editor.
2. Pastikan status eksekusi SQL berhasil.
3. Unggah isi folder proyek ini ke root branch GitHub `dehagram` (jangan ke `main`) dan tunggu Cloudflare Pages selesai deploy.
4. Masuk ke Dehagram, buka menu **Teman** atau **Jelajahi**, lalu cari nama anggota.
5. Uji dengan dua akun: kirim permintaan dari akun pertama, lalu masuk ke akun kedua untuk menerima/menolak.
6. Notifikasi permintaan dan penerimaan teman akan masuk ke notifikasi Dehagram.

Catatan privasi: daftar permintaan dan teman hanya dapat dibaca oleh akun yang terlibat. Pencarian anggota hanya menampilkan nama dan bio profil yang memang tersedia bagi anggota yang sudah masuk.


## Chat pribadi real-time
1. Pastikan migrasi `friends_migration.sql` sudah dijalankan.
2. Jalankan `supabase/chat_migration.sql` satu kali di Supabase SQL Editor.
3. Jika Realtime belum aktif, buka Database > Publications > supabase_realtime dan aktifkan tabel `messages`.
4. Deploy seluruh isi folder ini ke branch `dehagram` di GitHub.
5. Uji dengan dua akun yang sudah berteman: kirim pesan dari akun pertama dan pastikan pesan muncul langsung di akun kedua.

Chat hanya tersedia untuk teman yang sudah menerima permintaan pertemanan. Isi pesan dibatasi 5.000 karakter.


## Status pesan dan notifikasi pesan baru
1. Di Supabase SQL Editor, jalankan `supabase/message_status_migration.sql` satu kali.
2. Pastikan tabel `messages` termasuk dalam publication `supabase_realtime`.
3. Deploy isi folder ini ke branch `dehagram` di GitHub.
4. Uji dengan dua akun yang sudah berteman: kirim pesan, biarkan penerima membuka aplikasi, lalu buka percakapan untuk melihat status `Dibaca`.

Status:
- Terkirim: pesan tersimpan di database.
- Diterima: aplikasi penerima menerima pesan saat online.
- Dibaca: penerima membuka percakapan dan pesan ditandai telah dibaca.

Badge Pesan menunjukkan jumlah pesan yang belum dibaca. Badge Notifikasi juga menerima pemberitahuan pesan baru.


## Status Online/Offline dan Sedang Mengetik
1. Di Supabase Dashboard → SQL Editor, jalankan file `supabase/presence_typing_migration.sql` satu kali. Migrasi ini mengatur akses Realtime untuk status online dan indikator mengetik antar teman yang sudah diterima.
2. Pastikan status SQL berhasil tanpa error. Tidak ada tabel baru yang dibuat dan pesan lama tidak diubah.
3. Deploy seluruh isi folder proyek ini ke branch GitHub `dehagram` (jangan ke `main`) dan tunggu Cloudflare Pages selesai.
4. Uji dengan dua akun yang sudah berteman. Login keduanya di browser/perangkat berbeda. Buka menu Pesan: titik hijau menandakan teman online. Buka percakapan, lalu mulai mengetik dari akun satunya: indikator “Sedang mengetik…” akan muncul.

Status online memakai Supabase Realtime Presence. Indikator mengetik memakai Realtime Broadcast sementara, bukan disimpan sebagai pesan di database. Status offline dapat membutuhkan beberapa detik untuk diperbarui setelah browser/perangkat terputus.


## Stories Dehagram (foto/video 24 jam)
1. Buka Supabase Dashboard → SQL Editor. Jalankan seluruh isi `supabase/stories_migration.sql` satu kali.
2. Pastikan hasil SQL berhasil. Migrasi menambahkan kolom jenis media/keterangan, tabel daftar penonton, dan bucket Storage `story-media`; tidak menghapus Story atau postingan lama.
3. Deploy seluruh isi folder `App-home-dehagram` ke root branch GitHub `dehagram` (jangan ke `main`) dan tunggu Cloudflare Pages selesai.
4. Masuk ke Dehagram. Pada panel Stories tekan **Tambah Story**, pilih foto atau video, lalu bagikan.
5. Akun teman dapat menekan lingkaran Story untuk melihatnya. Story otomatis tidak ditampilkan lagi setelah 24 jam. Pemilik Story dapat melihat nama penonton dan menghapus Story sendiri.

Batas unggahan: foto maksimal 10 MB; video MP4/WEBM maksimal 30 MB. Bucket Story terpisah dari bucket media postingan.

## Balasan dan reaksi Stories

1. Buka Supabase Dashboard → SQL Editor.
2. Jalankan `supabase/story_interactions_migration.sql` satu kali setelah migrasi Stories sebelumnya.
3. Upload isi folder `App-home-dehagram` ke branch `dehagram` dan tunggu Cloudflare Pages selesai deploy.
4. Uji dengan dua akun yang sudah berstatus teman/accepted: akun kedua membuka Story akun pertama, memberi reaksi atau mengirim balasan. Akun pertama akan menerima notifikasi dan dapat melihat interaksi pada Story miliknya.

Migrasi ini menambah tabel `story_reactions` dan `story_replies`; tidak perlu menjalankan ulang `schema.sql`.


## Highlight Story
1. Jalankan `supabase/highlights_migration.sql` satu kali di Supabase SQL Editor.
2. Deploy isi folder ini ke branch `dehagram`.
3. Buka Story milik sendiri, lalu tekan **Simpan ke Highlight**.
4. Isi nama kategori, misalnya Kegiatan Pesantren. URL sampul bersifat opsional.
5. Highlight milik akun tampil di bawah deretan Stories Anda. Tekan untuk melihat; tekan **Hapus** untuk menghapus kategori dan seluruh isinya.

Highlight menyimpan salinan URL media dan keterangan, sehingga tetap tersedia setelah Story biasa kedaluwarsa.


## Reels
1. Jalankan `supabase/reels_migration.sql` satu kali di Supabase SQL Editor.
2. Deploy seluruh isi folder ini ke branch `dehagram`.
3. Buka menu Reels untuk mengunggah video, memberi suka, berkomentar, dan melihat jumlah tayangan unik per akun.
4. Video disimpan pada bucket publik `reel-media`; jangan unggah konten pribadi atau sensitif. Batas upload aplikasi 100 MB.


## Pembaruan: Berbagi Reels ke Story dan Profil Anggota

1. Jalankan `supabase/reel_sharing_profile_migration.sql` satu kali di Supabase SQL Editor.
2. Upload isi folder `App-home-dehagram` ke branch GitHub `dehagram`.
3. Pada halaman Reels tersedia tombol **Bagikan ke Story**, **Simpan**, dan **Profil anggota**.
4. Profil sendiri memiliki tab **Reels saya** dan **Reels tersimpan**. Profil anggota menampilkan Reels miliknya.

Berbagi ke Story membuat Story video baru menggunakan URL video Reels dan masa tayang default 24 jam.


## Pembaruan Jelajahi (Explore)

Menu Jelajahi kini menyediakan pencarian anggota berdasarkan nama, pencarian postingan dan Reels berdasarkan caption/hashtag, serta tab Semua, Postingan, Reels, dan Anggota. Hasil postingan publik dan Reels ditampilkan dalam galeri responsif; memilih anggota membuka profilnya, sedangkan memilih konten mengarahkan ke konten terkait di Beranda atau Reels.

Pembaruan Explore menggunakan tabel yang sudah ada (`profiles`, `posts`, dan `reels`), sehingga tidak memerlukan migrasi SQL tambahan. Pastikan migrasi fitur sebelumnya sudah diterapkan dan kebijakan RLS untuk konten publik tetap aktif.

## Live Premium tahap 1: Reaksi dan Hadiah Virtual
1. Buka Supabase Dashboard → SQL Editor.
2. Jalankan `supabase/live_gifts_migration.sql` satu kali. Migrasi ini menambahkan tabel hadiah apresiasi virtual dan RLS.
3. Upload seluruh isi ZIP terbaru ke root branch GitHub `dehagram` dan tunggu Cloudflare Pages selesai deploy.
4. Uji menggunakan dua akun: akun pertama mulai Live, akun kedua masuk sebagai penonton.
5. Coba tombol reaksi (❤️ 👏 😂 🔥 😍) dan hadiah (🌹 Mawar, ⭐ Bintang, 💚 Hati). Pastikan animasi reaksi muncul di layar kedua akun dan hadiah tampil di daftar apresiasi.

Catatan: hadiah tahap ini hanya apresiasi virtual tanpa koin, uang, atau pembayaran. Reaksi disiarkan melalui Supabase Realtime Broadcast; hadiah disimpan pada tabel `live_gifts` dan disinkronkan melalui Postgres Changes. Batas Live WebRTC beta maksimal 4 penonton per host tetap berlaku.


## Live Co-host (beta)
- Host dapat mengundang satu penonton yang sedang berada di ruang Live melalui tombol **Undang co-host**.
- Masukkan User ID akun teman (UUID Supabase). Teman harus sudah membuka siaran sebagai penonton agar menerima undangan.
- Teman menerima dialog persetujuan dan izin kamera/mikrofon. Setelah diterima, video co-host tampil sebagai jendela kecil di layar host.
- Fitur memakai WebRTC peer-to-peer dan Supabase Realtime Broadcast; tidak memerlukan migrasi SQL tambahan.
- Untuk uji coba, gunakan HTTPS dan dua akun/perangkat. Koneksi lintas jaringan yang ketat mungkin membutuhkan TURN server; implementasi beta ini hanya mengonfigurasi STUN publik.
- Host dapat mengakhiri siaran untuk menutup seluruh koneksi. Co-host dapat keluar dengan meninggalkan ruang Live.

## Pembaruan Live Moderator + Notifikasi Live

Pembaruan ini menambahkan:
- Host dapat menunjuk moderator menggunakan User ID anggota.
- Host dan moderator dapat menghapus komentar Live yang tidak pantas.
- Pengikut menerima notifikasi saat akun yang diikuti memulai siaran Live.
- Menekan notifikasi `memulai siaran Live` akan membuka siaran tersebut.

### Instalasi pembaruan
1. Buka Supabase Dashboard → SQL Editor.
2. Jalankan `supabase/live_moderation_notifications_migration.sql` satu kali.
3. Upload seluruh isi paket ini ke GitHub repository `dehagram`, branch `dehagram`.
4. Tunggu Cloudflare Pages selesai deploy.
5. Uji dengan dua akun yang saling mengikuti: akun A mulai Live, akun B membuka notifikasi dan masuk ke siaran.
6. Saat Live, host klik **Moderator**, masukkan User ID anggota; moderator dapat menghapus komentar.

Catatan: notifikasi Live hanya dikirim kepada akun yang sudah mengikuti host. Moderator ditetapkan per siaran dan tidak otomatis menjadi moderator pada siaran berikutnya. Gunakan User ID akun, bukan email atau nama tampilan.


## Login dengan Google / Gmail

Aplikasi kini menyediakan tombol **Lanjutkan dengan Google** menggunakan Supabase Auth OAuth. Agar aktif, lakukan konfigurasi satu kali di dashboard:

1. Buka Google Cloud Console → APIs & Services → Credentials.
2. Buat OAuth Client ID dengan tipe **Web application**.
3. Pada Authorized redirect URIs, tambahkan:
   `https://tbfvrmxaodgupinvnucy.supabase.co/auth/v1/callback`
4. Salin Client ID dan Client Secret.
5. Buka Supabase Dashboard → Authentication → Providers → Google.
6. Aktifkan Google, tempel Client ID dan Client Secret, lalu Save.
7. Buka Authentication → URL Configuration. Atur Site URL ke alamat domain Dehagram yang dipakai dan tambahkan domain tersebut ke Redirect URLs. Jika memakai domain Cloudflare Pages dan domain sendiri, tambahkan keduanya.
8. Deploy ulang file aplikasi ini.

Tombol Google akan mengarahkan pengguna ke halaman resmi Google. Setelah pengguna menyetujui, Supabase mengembalikan sesi login ke domain aplikasi. Tidak diperlukan perubahan tabel atau SQL untuk OAuth.

Catatan: jangan memasukkan Client Secret Google ke file frontend, GitHub, atau `config.js`. Simpan hanya di pengaturan Provider Google pada Supabase.
