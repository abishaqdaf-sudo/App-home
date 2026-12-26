# Guru AI PKBM Darul Hikam

Source aplikasi menggunakan Firebase project `adminpkbm-54583` dan Admin Utama `abishaqdaf@gmail.com`.

## Hak akses anggota
- Koleksi permohonan: `darul_hikam_access_requests/{uid}`.
- Field permohonan: `uid`, `email`, `nama`, `jabatan`, `status`.
- Status Firestore: `menunggu`, `disetujui`, `ditolak`.
- Admin Utama menyetujui/menolak dari Panel Admin · Permintaan Anggota.
- Tab **Hak Akses** pada Login Aplikasi digunakan anggota yang sudah punya akun untuk masuk dan memeriksa status.
- Anggota baru bisa memakai tab **Daftar** atau tombol **Lanjutkan dengan Google / Gmail**.

## Instalasi
1. Ekstrak ZIP.
2. Pastikan Firebase Authentication mengaktifkan Email/Password dan Google.
3. Pastikan domain aplikasi ada di Authentication → Settings → Authorized domains.
4. Salin seluruh isi `firestore.rules` ke Firestore Database → Rules, lalu Publish.
5. Deploy aplikasi dari folder `App-home-adminpkbm`.
6. Masuk sebagai `abishaqdaf@gmail.com` dan pastikan email Admin sudah diverifikasi.
7. Keluar, lalu uji dari akun Gmail lain melalui Daftar atau Google/Gmail.

## Catatan pengujian
Source sudah diperbarui untuk skema Rules Darul Hikam. Build dan koneksi Firebase live belum dapat diuji di lingkungan pembuatan ZIP ini; jalankan instalasi dependensi dan build di komputer/CI sebelum deploy.
