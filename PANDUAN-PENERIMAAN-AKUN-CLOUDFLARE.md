# Penerimaan Akun Guru

Halaman Penerimaan Akun membaca dan mengubah koleksi `user_approvals` di Firestore proyek `pkbm-admin`. Tidak perlu service account atau API server.

1. Publish `firestore.rules` di Firebase Console.
2. Masuk sebagai admin `abishaqdaf@gmail.com` dengan email terverifikasi.
3. Pendaftar baru tampil dengan status MENUNGGU. Akun lama tampil setelah pemiliknya login sekali.
