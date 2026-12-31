# Portal Wali Santri Darul Hikam

Portal terpisah dan read-only untuk wali. Firebase config diambil dari `firebase-applet-config.json` dan cocok dengan project `pkbm-admin`.

## Yang sudah ada
- Login Google.
- Pengajuan akses wali melalui koleksi `user_approvals` yang memang digunakan aplikasi Admin PKBM.
- Form NISN dan nama anak.
- Status menunggu persetujuan.
- Dashboard riwayat yang membaca koleksi `wali_absensi` (setelah integrasi backend/rules dipasang).

## PENTING — integrasi data belum aktif
Aplikasi guru menyimpan data pada `users/{teacherUid}/log_absensi/{attendanceId}`. Data tersebut bersifat per-akun guru. Portal wali tidak boleh membaca path guru secara langsung. Untuk menghindari kebocoran data, diperlukan:
1. Admin memverifikasi pengajuan lalu membuat `wali_links/{waliUid}` dengan field `nisnList: ['NISN_ANAK']`.
2. Backend tepercaya (Firebase Cloud Function/Admin SDK) menyalin setiap perubahan absensi dari `users/{teacherUid}/log_absensi/{attendanceId}` ke `wali_absensi/{teacherUid}_{attendanceId}` dengan field `nisn` yang diambil dari data_siswa milik guru, bukan dari input wali.
3. Firestore Rules harus membatasi pembacaan `wali_absensi` berdasarkan `wali_links/{request.auth.uid}`. Jangan menerapkan aturan longgar atau membuka koleksi absensi untuk semua pengguna.

Aplikasi ini sengaja tidak mengubah ZIP aplikasi guru dan tidak mengganti Firestore Rules yang sedang berjalan. Jangan deploy portal untuk penggunaan nyata sebelum fungsi mirror dan rules aman sudah dipasang serta diuji.

## Menjalankan
`npm install` lalu `npm run dev`; deploy hasil `npm run build` ke hosting statis (misalnya Cloudflare Pages).


## Edit NISN dan nama anak
Wali yang sudah aktif dapat membuka tombol "Edit data" dan mengirim koreksi.
Pengajuan masuk ke koleksi `wali_edit_requests` dengan status `MENUNGGU`.
Admin memverifikasi pengajuan, lalu memperbarui `wali_links/{waliUid}.nisnList`.
Perubahan dari wali tidak langsung mengubah data absensi atau tautan keamanan.
Tambahkan Rules `wali_edit_requests` dari file FIRESTORE-RULES-PERLU-DITINJAU.txt.

## Persetujuan otomatis Admin
Login menggunakan `abishaqdaf@gmail.com` yang sudah terverifikasi untuk membuka panel Admin. Panel memantau `user_approvals` berstatus `MENUNGGU`. Tombol **Setujui & hubungkan** menjalankan satu Firestore batch yang mengubah status menjadi `AKTIF` dan membuat/memperbarui `wali_links/{UID wali}` dengan `nisnList: [NISN anak]`. Akun wali biasa tidak mendapat hak menulis `wali_links`; Rules Firestore tetap menjadi pengaman utama.

Catatan: versi ini membaca satu NISN dari format pengajuan yang sudah dipakai Portal saat ini. Pengembangan untuk persetujuan beberapa anak dalam satu pengajuan dapat ditambahkan terpisah.

Panel Admin juga memeriksa wali yang sudah berstatus `AKTIF` tetapi belum memiliki tautan NISN (termasuk akun lama sebelum fitur otomatis tersedia). Admin dapat memilih **Buat penghubung** dari panel; tidak perlu menambah dokumen secara manual di Firebase Console.
