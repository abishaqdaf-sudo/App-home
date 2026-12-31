# Integrasi Absensi Wali Santri

## Firebase
Aplikasi ini menggunakan proyek `pkbm-admin` dari `firebase-applet-config.json`.

## Alur data
- Data utama guru tetap berada di `users/{guruUid}/log_absensi/{attendanceId}`.
- Saat absensi disimpan, aplikasi menyalin ringkasan ke `wali_absensi/{guruUid}_{attendanceId}` dengan `guruUid`, `idSiswa`, dan `nisn`.
- Pengajuan wali disimpan di `user_approvals/{waliUid}` dengan `role: Wali Santri` dan `nisn`.
- Admin utama `abishaqdaf@gmail.com` memeriksa NISN dan mengaktifkan akun dari menu Penerimaan Akun. Aktivasi membuat `wali_links/{waliUid}_{nisn}`.
- Firestore Rules membatasi pembacaan `wali_absensi` hanya untuk wali dengan link berstatus `AKTIF`.

## Penting sebelum deploy
1. Deploy `firestore.rules` dari paket ini ke Firestore project `pkbm-admin`.
2. Pastikan guru sudah berstatus `AKTIF` di `user_approvals` agar tetap dapat menyimpan data sesuai aturan.
3. Untuk data absensi lama, jalankan ulang simpan absensi agar salinan laporan wali dibuat; atau siapkan migrasi admin terkontrol.
4. Admin wajib mencocokkan NISN pengajuan wali dengan data siswa sebelum menekan Aktifkan.
5. Perubahan ini menambahkan salinan untuk wali, tetapi belum membuat tampilan/login aplikasi Wali Santri. Itu merupakan paket frontend terpisah yang akan membaca `wali_links` dan `wali_absensi`.
