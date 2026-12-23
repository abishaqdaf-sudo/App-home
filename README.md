# Darul Hikam — Administrasi Cloudflare Pages

Paket ini sengaja dibuat sebagai **static website satu halaman**. File `index.html` ada langsung di root repository, menggunakan URL hash (`#/`, `#/login`, `#/dashboard`, `#/students`) dan Firebase SDK modular dari CDN. Tidak perlu Next.js, npm, build command, atau folder `out`.

## Deploy dari GitHub ke Cloudflare Pages

1. Unduh ZIP lalu ekstrak.
2. Jika repository GitHub lama akan diganti seluruhnya, hapus file lama atau unggah isi folder paket ini ke root repository. Pastikan `index.html` berada di root, bukan di dalam subfolder.
3. Commit dan push ke branch `main`.
4. Di Cloudflare → Workers & Pages → Create application → Pages → Connect to Git, pilih repository.
5. Build settings:
   - Framework preset: **None**
   - Build command: **kosongkan**
   - Build output directory: `/` atau `.` (root)
   - Root directory: `/` (default)
6. Deploy. URL project administrasi dapat diarahkan ke `administrasi.darul-hikam.pages.dev`.

## Firebase yang harus diaktifkan

Project: `administrasi-7beae`

1. Firebase Console → Authentication → Sign-in method: aktifkan **Email/Password** dan **Google**.
2. Authentication → Settings → Authorized domains: tambahkan `administrasi.darul-hikam.pages.dev`.
3. Firestore Database → buat database `(default)`.
4. Firestore → Rules: salin dan publish isi `firestore.rules`.
5. Buat akun administrator di Authentication. Untuk akun Google, lakukan sign-in sekali agar akun tercatat.
6. Salin UID dari Authentication, lalu buat dokumen Firestore:
   - Collection: `userProfiles`
   - Document ID: `UID_PENGGUNA` (harus persis sama dengan UID Authentication)
   - Field `name`: string, misalnya `Administrator`
   - Field `role`: string, isi `admin`
7. Untuk pengurus lain, gunakan alur Ajukan Akun Operator. Admin menyetujui permohonan dari dashboard.

Pendaftaran operator membuat permohonan berstatus `pending`; hanya Admin yang dapat mengubah persetujuan. Jangan pernah memberikan role admin dari browser/client.

## Modul Data Santri

Dashboard menyediakan modul `#/students`. Admin dapat menambah, mengubah, dan menghapus data; pengurus hanya dapat membaca. Koleksi `students` menggunakan field utama: `nis`, `name`, `gender`, `status`, `birthPlace`, `birthDate`, `className`, `room`, `guardianName`, `guardianPhone`, dan `address`. NIS diperiksa agar tidak duplikat pada aplikasi. Rules Firestore membatasi penulisan koleksi `students` hanya untuk Admin.

## Koleksi yang dipakai dashboard

- `students`: `status` = `AKTIF`
- `registrations`: `status` = `BARU`, `DIVERIFIKASI`, atau `SELEKSI`
- `payments`: `status` = `LUNAS`, `amount` number, `paidAt` Firestore Timestamp
- `attendance`: `date` string `YYYY-MM-DD`, `status` = `HADIR`

Jika koleksi belum ada, statistik bisa nol. Dashboard membaca ringkasan dan menyediakan modul operasional sesuai bagian modul di bawah.

## Keamanan dan batasan

- Firebase Web API key pada `index.html` adalah konfigurasi publik untuk browser; jangan taruh service account/private key di sini.
- Rules memberi akses baca kepada admin/pengurus dan hak tulis kepada admin untuk koleksi yang disebut.
- Review rules sebelum memasukkan data nyata, dan siapkan backup, audit, pembatasan akses, App Check, kebijakan privasi, persetujuan wali, serta retensi data.
- Ini starter awal, bukan aplikasi produksi yang sudah diaudit.

## URL routing

Aplikasi memakai hash routes agar dapat berjalan sebagai satu file:
- `https://administrasi.darul-hikam.pages.dev/#/` — halaman depan administrasi
- `https://administrasi.darul-hikam.pages.dev/#/login` — login
- `https://administrasi.darul-hikam.pages.dev/#/dashboard` — dashboard setelah login


## Pendaftaran dan persetujuan akun operator

- Halaman `#/login` memiliki tombol **Ajukan Akun Operator**.
- Pendaftar membuat akun email/password. Aplikasi membuat dokumen `accessRequests/{uid}` dengan status `pending` (Menunggu).
- Permohonan hanya dapat dibaca oleh pemilik akun dan Admin.
- Admin melihat daftar permohonan pada dashboard, lalu memilih **Aktifkan** atau **Nonaktifkan**.
- Saat diaktifkan, aplikasi membuat/memperbarui `userProfiles/{uid}` dengan `role: pengurus` dan `status: active`.
- Saat dinonaktifkan, status permohonan dan profil diubah menjadi `inactive`. Akun tidak dapat membuka dashboard atau membaca koleksi operasional.
- Admin tetap menggunakan profil `role: admin`. Jangan pernah memberikan role admin melalui pendaftaran publik.

Catatan: penonaktifan di aplikasi membatasi akses Firestore dan dashboard, tetapi tidak menghapus atau menonaktifkan identitas di Firebase Authentication. Untuk benar-benar menonaktifkan akun pada lapisan Authentication diperlukan proses Admin SDK tepercaya (misalnya Cloud Functions/server), bukan secret admin di browser.


## Modul Keuangan dan Pembayaran

Dashboard menyediakan menu `#/finance`. Modul ini memakai koleksi Firestore `payments` dan menghubungkan transaksi dengan dokumen di `students`. Admin dapat mencatat, mengubah, menghapus, dan mengubah status menjadi `LUNAS` atau `BELUM_LUNAS`; pengurus hanya dapat membaca. Data transaksi mencakup `studentId`, `studentName`, `nis`, `feeType`, `amount`, `month`, `year`, `status`, `paidAt`, `note`, serta metadata waktu/pengguna. Aplikasi mencegah duplikasi berdasarkan santri, jenis pembayaran, bulan, dan tahun.

Sebelum dipakai untuk pembukuan resmi, uji seluruh alur dengan data contoh dan tetapkan prosedur rekonsiliasi/backup. Modul ini belum membuat kuitansi bernomor, laporan kas, ekspor, atau integrasi pembayaran bank.


## Modul Absensi Santri

- Buka menu **Absensi** dari dashboard.
- Pilih tanggal dan cari santri berdasarkan nama/NIS.
- Pilih status Hadir, Izin, Sakit, atau Alpa. Catatan bersifat opsional.
- Tekan **Simpan absensi**. Data disimpan pada koleksi `attendance` dengan satu dokumen per tanggal dan santri.
- Admin dan pengurus aktif dapat membuat/memperbarui absensi; hanya Admin yang dapat menghapus data melalui akses Firestore.

Setelah mengganti file di GitHub, pastikan memublikasikan `firestore.rules` terbaru di Firebase Console → Firestore Database → Rules.

## Modul Tahfidz & Hafalan Santri

- Buka menu **Tahfidz** dari dashboard (`#/tahfidz`).
- Catat santri aktif, tanggal, jenis catatan (setoran hafalan baru atau murojaah), juz, nama surah, ayat awal/akhir, kualitas hafalan, dan catatan pengurus.
- Riwayat dapat dicari berdasarkan nama santri, NIS, surah, jenis catatan, atau isi catatan.
- Ringkasan menampilkan total catatan, jumlah setoran, jumlah murojaah, dan catatan hari ini.
- Admin dan pengurus aktif dapat menambah serta mengubah catatan; hanya Admin yang dapat menghapus.
- Data tersimpan pada koleksi Firestore `tahfidz`.

**Penting:** paket ini menyertakan Firestore Rules terbaru. Setelah deploy, salin seluruh isi `firestore.rules` ke Firebase Console → Firestore Database → Rules, lalu klik **Publish**. Uji dulu menggunakan data contoh sebelum menginput data sebenarnya.


## Modul Akademik & Raport
- Input dan ubah nilai santri per mata pelajaran, semester, dan tahun ajaran.
- Nilai divalidasi pada rentang 0–100.
- Rekap jumlah nilai, rata-rata, jumlah nilai tuntas (batas tampilan 75), dan jumlah santri yang dinilai.
- Pencarian nilai berdasarkan santri, NIS, pelajaran, kelas, semester, dan tahun ajaran.
- Cetak raport melalui dialog cetak browser. Hasil cetak dikelompokkan per santri.
- Admin dan pengurus aktif dapat menambah/mengubah nilai; hanya Admin dapat menghapus.
- Koleksi Firestore baru: `academicGrades`.
- Setelah deploy, publikasikan `firestore.rules` terbaru ke Firebase Console.


## Modul operasional tambahan (versi lanjutan)

Dashboard kini mengaktifkan seluruh menu yang sebelumnya placeholder:
- **Pendaftaran Santri** (`registrations`): pencatatan calon santri, data wali, tahun masuk, dan status proses.
- **Jadwal Pelajaran** (`schedules`): hari, jam, kelas, mata pelajaran/kegiatan, pengampu, dan ruang.
- **Asrama** (`dormitories`): data kamar, kapasitas, jumlah penghuni, dan penanggung jawab. Validasi mencegah penghuni melebihi kapasitas.
- **Perizinan** (`permits`): pencatatan izin santri, tujuan, alasan, waktu, persetujuan wali, dan status kembali.
- **Informasi Wali** (`guardianMessages`): penyusunan serta pengarsipan pesan/informasi wali. Modul ini mencatat status komunikasi; belum mengirim WhatsApp/SMS otomatis.
- **Pengaturan** (`appSettings`): penyimpanan pasangan nama pengaturan dan nilai; hanya Admin yang dapat membuka modul ini.

Admin dapat menambah, mengubah, dan menghapus data. Pengurus aktif dapat menambah dan mengubah data operasional; penghapusan hanya Admin. Pengaturan hanya Admin. Untuk mengaktifkan akses modul-modul ini di Firebase, **publikasikan ulang seluruh `firestore.rules`**. Uji terlebih dahulu dengan data contoh. Modul Informasi Wali belum terhubung ke penyedia pesan eksternal.


## Pengajuan Hak Akses melalui Email dan Google
Halaman `Minta Hak Akses` kini menyediakan dua metode pengajuan:
- Email: membuat akun Firebase Authentication dengan email dan kata sandi.
- Google: memilih akun Google melalui Firebase Authentication.

Keduanya mengirim permohonan ke koleksi `accessRequests` dengan status `pending`, jabatan yang dimohon, dan keterangan opsional. Admin dapat meninjau permohonan dari panel hak akses.

**Penting:** setelah mengganti `index.html`, terbitkan juga aturan `firestore.rules` yang disertakan pada ZIP ini melalui Firebase Console → Firestore Database → Rules. Aturan tersebut menambahkan izin validasi untuk `requestedRole`, `note`, dan `authMethod` pada dokumen permohonan. Jangan menghapus aturan koleksi lain.


## Cetak Kuitansi Pembayaran (tambahan)

- Pada menu **Keuangan & Pembayaran**, transaksi berstatus `LUNAS` menampilkan tombol **Cetak kuitansi**.
- Kuitansi memuat nomor otomatis berbasis tanggal pembayaran dan ID transaksi, nama santri, NIS, jenis dan periode pembayaran, nominal, terbilang, serta area tanda tangan.
- Tombol membuka dialog cetak browser; pilih printer atau **Save as PDF** untuk menyimpan PDF.
- Kuitansi hanya dapat dicetak untuk transaksi berstatus `LUNAS`. Nomor kuitansi dihitung konsisten dari dokumen transaksi yang sama sehingga dapat dicetak ulang.
- Fitur ini tidak mengubah struktur koleksi Firestore dan tidak memerlukan perubahan `firestore.rules`.

Sebelum penggunaan operasional, lakukan uji cetak dengan transaksi contoh dan pastikan identitas lembaga serta prosedur tanda tangan sesuai kebijakan pesantren.


## Laporan Keuangan Bulanan dan Tahunan (tambahan)

- Pada menu **Keuangan & Pembayaran**, panel **Laporan keuangan** menampilkan rekap pemasukan transaksi berstatus `LUNAS` dan total tagihan yang belum lunas.
- Filter tahun dan bulan mengubah ringkasan serta tabel rekap. Pilihan semua bulan menampilkan rekap Januari–Desember pada tahun terpilih.
- **Ekspor Excel** mengunduh file CSV UTF-8 yang dapat dibuka di Microsoft Excel atau LibreOffice. Kolom mencakup tanggal pembayaran/pencatatan, nama santri, NIS, jenis pembayaran, periode tagihan, status, nominal, dan catatan.
- **Cetak PDF** membuka tampilan laporan siap cetak. Pada dialog printer browser, pilih **Save as PDF** untuk menyimpan berkas PDF.
- Pemasukan dihitung hanya dari transaksi `LUNAS`; tunggakan dihitung dari transaksi selain `LUNAS`. Tanggal laporan menggunakan `paidAt` untuk transaksi lunas dan `createdAt` untuk transaksi yang belum lunas, dengan fallback ke bulan/tahun tagihan bila tanggal tidak tersedia.
- Fitur ini menggunakan koleksi `payments` yang sudah ada dan tidak memerlukan perubahan `firestore.rules`.

Sebelum pembukuan resmi, cocokkan hasil rekap dengan bukti transaksi dan lakukan pengujian memakai data contoh.


## Integrasi WhatsApp Fonnte

Aplikasi menyediakan menu **WhatsApp Wali** khusus Admin dan Cloudflare Pages Function di `functions/api/fonnte-send.js`. Token Fonnte tidak disimpan di browser atau Firestore.

### Memasang token Fonnte di Cloudflare

1. Buka Cloudflare Dashboard → Workers & Pages → pilih project Pages administrasi.
2. Buka Settings → Variables and Secrets → Add.
3. Tambahkan **Secret** dengan nama `FONNTE_TOKEN` dan isi token perangkat Fonnte. Jangan menggunakan Variable biasa untuk token rahasia.
4. Simpan lalu lakukan redeploy. Pastikan folder `functions/` ikut berada di root project yang dideploy, sejajar dengan `index.html`.
5. Login sebagai Admin, buka menu **WhatsApp Wali**, pilih santri, isi pesan, lalu lakukan uji kirim ke nomor yang Anda kuasai.

### Otomatisasi pembayaran

Di menu WhatsApp Wali, Admin dapat mengaktifkan **notifikasi pembayaran lunas otomatis**. Setelah aktif, saat Admin mengubah transaksi menjadi `LUNAS`, aplikasi mencoba mengirim konfirmasi ke nomor `guardianPhone` santri terkait. Pesan hanya terkirim jika nomor wali tersedia dan Cloudflare Secret sudah terpasang. Pastikan wali telah menyetujui pemberitahuan WhatsApp.

### Catatan operasional dan keamanan

- Pengiriman melalui endpoint server-side memverifikasi Firebase ID token dan memastikan role `admin` sebelum memanggil Fonnte.
- Jangan menaruh token Fonnte di `index.html`, Firestore, GitHub, atau pesan chat.
- Menu dan pengiriman hanya tersedia untuk Admin. Pengurus tidak diberi akses mengirim dari menu ini.
- Riwayat permintaan kirim dicatat ke koleksi `guardianMessages`; status `TERKIRIM` berarti Fonnte menerima permintaan, bukan bukti bahwa penerima sudah membaca pesan.
- Otomatisasi saat pembayaran membutuhkan nomor `guardianPhone` yang benar dan persetujuan wali. Uji di nomor internal terlebih dahulu.
- Pastikan project Cloudflare Pages mendukung Pages Functions dan folder `functions/` diunggah pada root project.
