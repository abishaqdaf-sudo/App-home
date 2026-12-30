# Integrasi Login & Persetujuan Anggota — DINNIYAH DARUL HIKAM

Proyek ini menggunakan Firebase project `dinniyah` dan Firestore database `(default)`.

## Fitur yang ditambahkan
- Login email + kata sandi.
- Pendaftaran email + kata sandi dan email verifikasi.
- Login Google/Gmail.
- Login email + kata sandi, pendaftaran email, verifikasi email, dan reset kata sandi.
- Reset kata sandi melalui email.
- Akun anggota baru masuk ke `user_approvals/{uid}` dengan status `MENUNGGU`.
- Hanya email Admin Utama `abishaqdaf@gmail.com` yang telah terverifikasi yang dapat menyetujui/menolak permintaan.
- Profil anggota yang disetujui tersimpan di `users/{uid}` dengan `status: approved` dan jabatan.
- Fitur aplikasi dan subkoleksi data pengguna hanya dapat dibuka setelah status disetujui.

## Langkah pemasangan
1. Pastikan Authentication mengaktifkan provider **Email/Password** dan **Google**.
2. Konfigurasi web proyek `dinniyah` sudah ada di `firebase-applet-config.json`; variabel `VITE_FIREBASE_*` tidak diperlukan.
3. Pada Authentication → Settings → Authorized domains, tambahkan domain tempat aplikasi dijalankan (misalnya domain Blogger, domain Vercel, dan domain hosting sendiri).
4. Pastikan Firestore Database `(default)` sudah dibuat.
5. Firebase Console → Firestore Database → Rules: salin isi `firestore.rules`, lalu klik **Publish**. Aturan ini menggantikan rules lama yang mengizinkan semua orang membaca/menulis.
6. Pastikan akun `abishaqdaf@gmail.com` memang akun Admin dan emailnya sudah terverifikasi. Masuk memakai Google/Gmail atau email-kata sandi yang telah diverifikasi.
7. Deploy ulang aplikasi frontend setelah mengganti source.

## Struktur data
- `user_approvals/{uid}`: data permintaan, status `MENUNGGU`, `AKTIF`, atau `DITOLAK`.
- `users/{uid}`: profil dan hak akses anggota yang sudah disetujui.
- `users/{uid}/data_siswa`, `mapel`, `jadwal`, dan koleksi lain: data kerja masing-masing akun.

## Catatan keamanan
- Jangan mengganti Firestore Rules dengan `allow read, write: if true`.
- Admin ditentukan di sisi Rules berdasarkan email `abishaqdaf@gmail.com` **dan** klaim `email_verified == true`, bukan berdasarkan pilihan role dari browser.
- Firebase Web API key pada konfigurasi frontend memang dipakai oleh aplikasi web; jangan pernah menambahkan service-account private key atau API secret server ke frontend.
- Kode sumber ini belum dapat diuji build di lingkungan ini karena instalasi dependensi npm mengalami timeout. Jalankan `npm install` lalu `npm run build` di komputer/CI sebelum deploy.


## Deploy via CLI (proyek dinniyah)
```
npm i -g firebase-tools
firebase login
firebase deploy --only firestore:rules
```
File `.firebaserc` sudah mengarah ke proyek `dinniyah`.
