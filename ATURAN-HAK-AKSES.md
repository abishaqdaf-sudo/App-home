# Aturan Login dan Hak Akses Guru AI DINNIYAH DARUL HIKAM

## Admin Utama
- Email tunggal Admin Utama: `abishaqdaf@gmail.com`.
- Akun Admin harus memiliki email terverifikasi di Firebase Authentication.
- Setelah verifikasi, aplikasi membuat/memperbarui profil `users/{uid}` dengan `role: Admin Utama` dan `status: approved`.
- Hanya Admin Utama yang dapat membaca daftar permintaan seluruh anggota, menyetujui, menolak, atau menghapus permintaan.

## Anggota/Guru
- Guru dapat mendaftar dengan email/password atau masuk dengan Google.
- Saat belum memiliki profil yang disetujui, aplikasi membuat satu dokumen `user_approvals/{uid}` berstatus `MENUNGGU`.
- Akun pending atau rejected tidak dapat membuka dashboard maupun koleksi data pengguna.
- Login berulang tidak mengubah permintaan rejected menjadi pending lagi.
- Guru harus menunggu Admin Utama menyetujui permintaan. Setelah disetujui, profil dibuat di `users/{uid}` dengan `status: approved` dan jabatan yang dipilih Admin.
- Halaman menunggu persetujuan menyediakan tombol **Periksa Status** agar anggota dapat memeriksa persetujuan tanpa harus keluar dan masuk kembali.

## Wajib diterapkan di Firebase
1. Salin isi `firestore.rules` ke Firebase Console → Firestore Database → Rules.
2. Klik **Publish**.
3. Pastikan Email/Password dan Google aktif di Firebase Authentication.
4. Pastikan akun `abishaqdaf@gmail.com` dapat login dan emailnya sudah terverifikasi.

> Jangan menghapus aturan Firestore dan jangan memberi hak Admin melalui perubahan dokumen dari akun guru. Persetujuan dilakukan melalui aplikasi oleh Admin Utama.


## Deploy via CLI (proyek dinniyah)
```
npm i -g firebase-tools
firebase login
firebase deploy --only firestore:rules
```
File `.firebaserc` sudah mengarah ke proyek `dinniyah`.
