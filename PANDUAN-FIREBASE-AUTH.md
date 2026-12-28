# Integrasi Login & Persetujuan Anggota — PKBM Darul Hikam

Proyek ini menggunakan Firebase project `adminpkbm-54583` dan Firestore database `(default)`.

## Fitur yang ditambahkan
- Login email + kata sandi.
- Pendaftaran email + kata sandi dan email verifikasi.
- Login Google/Gmail.
- Login email + kata sandi, pendaftaran email, verifikasi email, dan reset kata sandi.
- Reset kata sandi melalui email.
- Akun anggota baru masuk ke `access_requests/{uid}` dengan status `pending`.
- Hanya email Admin Utama `abishaqdaf@gmail.com` yang telah terverifikasi yang dapat menyetujui/menolak permintaan.
- Profil anggota yang disetujui tersimpan di `users/{uid}` dengan `status: approved` dan jabatan.
- Fitur aplikasi dan subkoleksi data pengguna hanya dapat dibuka setelah status disetujui.

## Langkah pemasangan
1. Pastikan Authentication mengaktifkan provider **Email/Password** dan **Google**.
2. Untuk deployment project `adminpkbm-54583`, isi seluruh variabel `VITE_FIREBASE_*` dari Firebase Console sesuai `.env.example`. ZIP sumber ini membawa konfigurasi fallback project lama `darulhikam-c9ec7`; jangan deploy tanpa override konfigurasi tersebut.
3. Pada Authentication → Settings → Authorized domains, tambahkan domain tempat aplikasi dijalankan (misalnya domain Blogger, domain Vercel, dan domain hosting sendiri).
4. Pastikan Firestore Database `(default)` sudah dibuat.
5. Firebase Console → Firestore Database → Rules: salin isi `firestore.rules`, lalu klik **Publish**. Aturan ini menggantikan rules lama yang mengizinkan semua orang membaca/menulis.
6. Pastikan akun `abishaqdaf@gmail.com` memang akun Admin dan emailnya sudah terverifikasi. Masuk memakai Google/Gmail atau email-kata sandi yang telah diverifikasi.
7. Deploy ulang aplikasi frontend setelah mengganti source.

## Struktur data
- `access_requests/{uid}`: data permintaan, status `pending`, `approved`, atau `rejected`.
- `users/{uid}`: profil dan hak akses anggota yang sudah disetujui.
- `users/{uid}/data_siswa`, `mapel`, `jadwal`, dan koleksi lain: data kerja masing-masing akun.

## Catatan keamanan
- Jangan mengganti Firestore Rules dengan `allow read, write: if true`.
- Admin ditentukan di sisi Rules berdasarkan email `abishaqdaf@gmail.com` **dan** klaim `email_verified == true`, bukan berdasarkan pilihan role dari browser.
- Firebase Web API key pada konfigurasi frontend memang dipakai oleh aplikasi web; jangan pernah menambahkan service-account private key atau API secret server ke frontend.
- Kode sumber ini belum dapat diuji build di lingkungan ini karena instalasi dependensi npm mengalami timeout. Jalankan `npm install` lalu `npm run build` di komputer/CI sebelum deploy.
