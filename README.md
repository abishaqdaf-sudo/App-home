# SIM Pesantren Darul Hikam — Firebase + Cloudflare Pages

Starter v1.1.0 untuk Pondok Pesantren Darul Hikam, Kebumen.

## Teknologi dan status

- Next.js 15 App Router dengan **static export** ke folder `out/`.
- Firebase Authentication: email/password dan Google popup.
- Cloud Firestore untuk profil akses dan ringkasan dashboard.
- Cloudflare Pages + GitHub untuk hosting dan deployment otomatis.
- Tidak memakai PostgreSQL/Prisma lagi.

**Penting:** Ini adalah starter aplikasi. Dashboard ringkasan membaca data Firestore, tetapi modul Pendaftaran, Santri, Keuangan, Absensi, Tahfidz, Akademik, Jadwal, Asrama, Perizinan, Komunikasi, dan Pengaturan masih berupa kerangka navigasi. Jangan gunakan untuk operasional atau menyimpan data santri sungguhan sebelum seluruh modul, validasi, audit, backup, uji keamanan, dan kebijakan privasi selesai.

## 1. Persiapan Firebase

Proyek sudah dikonfigurasi untuk `administrasi-7beae`.

1. Buka Firebase Console: https://console.firebase.google.com/project/administrasi-7beae
2. Di **Authentication → Sign-in method**, aktifkan **Email/Password** dan **Google**.
3. Pada Authentication → Settings → Authorized domains, tambahkan domain Pages hasil deploy, misalnya `nama-proyek.pages.dev`. Tambahkan domain kustom jika nanti dipakai.
4. Buka **Firestore Database** dan buat database `(default)`. Pilih lokasi yang sesuai dan dekat pengguna. Lokasi database tidak dapat diubah setelah dibuat.
5. Pasang aturan dari file `firestore.rules` melalui Firestore → Rules, lalu Publish.
6. Buat akun staf di Authentication. Untuk Google, lakukan login pertama kali agar user dibuat di Authentication.
7. Buka Firestore → Data, buat koleksi `userProfiles`. Buat dokumen dengan **Document ID persis UID** dari Authentication, misalnya:
   `userProfiles/UID_PENGGUNA`
   Isi field:
   - `name` (string), contoh `Administrator`
   - `role` (string), nilai `admin` atau `pengurus`

Akun pertama harus diberi `role: admin` secara manual di Firestore Console. Jangan izinkan pendaftaran publik atau membuat role admin dari browser. Admin dapat mengatur profil staf berikutnya lewat Console sampai modul manajemen pengguna dibuat.

## 2. Struktur data Firestore yang dibaca dashboard

Dashboard menghitung dokumen dari koleksi berikut:
- `students`: dokumen santri, field `status: "AKTIF"`.
- `registrations`: field `status` salah satu `BARU`, `DIVERIFIKASI`, `SELEKSI`.
- `payments`: field `status: "LUNAS"`, `amount` (number), `paidAt` (Firestore Timestamp).
- `attendance`: field `date` string `YYYY-MM-DD`, `status: "HADIR"`.

Data contoh tidak dibuat otomatis. Jika koleksi belum ada, angka dashboard akan nol. Firestore Rules pada paket ini membatasi baca kepada akun dengan profil `admin`/`pengurus`; hanya `admin` dapat menulis data koleksi operasional melalui klien. Aturan ini adalah baseline, bukan pengganti review keamanan sebelum produksi.

## 3. Jalankan di komputer

Persyaratan: Node.js 20.9+ dan npm.

```bash
npm install
cp .env.example .env.local
npm run dev
```

Di Windows PowerShell, ganti perintah salin menjadi:
```powershell
Copy-Item .env.example .env.local
```

Konfigurasi Firebase sudah terisi pada `.env.example`. File `.env.local` hanya untuk pengembangan lokal dan tidak boleh di-commit. Buka http://localhost:3000.

Untuk membuat build statis lokal:
```bash
npm run build
```
Hasil website berada di folder `out/`.

## 4. Upload source ke GitHub

1. Ekstrak ZIP.
2. Buat repository kosong di https://github.com/new, misalnya `darul-hikam`.
3. Buka terminal pada folder hasil ekstrak, lalu jalankan:

```bash
git init
git add .
git commit -m "Darul Hikam Firebase starter"
git branch -M main
git remote add origin https://github.com/USERNAME/darul-hikam.git
git push -u origin main
```

Ganti `USERNAME` dengan username GitHub Anda. Jika Git meminta autentikasi, ikuti proses login GitHub.

## 5. Deploy GitHub ke Cloudflare Pages

1. Masuk ke https://dash.cloudflare.com/ → **Workers & Pages**.
2. Pilih **Create application** → **Pages** → **Connect to Git**.
3. Hubungkan GitHub dan pilih repository `darul-hikam`.
4. Pilih framework preset **Next.js (Static HTML Export)**.
5. Isi konfigurasi:
   - Production branch: `main`
   - Build command: `npx next build` (atau `npm run build`)
   - Build output directory: `out`
   - Root directory: `/` (kosong/default)
6. Sebelum deploy, buka **Environment variables** (Production dan Preview) lalu tambahkan variabel berikut dengan nilai yang sama seperti `.env.example`:
   - `NEXT_PUBLIC_FIREBASE_API_KEY`
   - `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`
   - `NEXT_PUBLIC_FIREBASE_PROJECT_ID`
   - `NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET`
   - `NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID`
   - `NEXT_PUBLIC_FIREBASE_APP_ID`
   - `NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID`
   Nilai Firebase Web config memang akan masuk ke bundle browser. Jangan menambahkan service-account key atau rahasia admin di sini.
7. Klik **Save and Deploy**. Cloudflare akan memberikan alamat `https://NAMA-PROYEK.pages.dev`.
8. Tambahkan alamat `pages.dev` tersebut ke Firebase Authentication → Settings → Authorized domains.
9. Tes login email dan Google, lalu tes akses dashboard.

Setiap `git push` ke branch `main` akan memicu build dan deployment otomatis. Pull request/branch lain dapat menghasilkan preview deployment.

## 6. Catatan keamanan penting

- Firebase Web API key yang diawali `AIza...` memang konfigurasi publik untuk aplikasi web. Keamanan data bergantung pada Firestore Security Rules, Authentication, dan App Check—bukan menyembunyikan API key.
- Jangan pernah commit service-account JSON, private key, password, token admin, atau rahasia lainnya.
- Jangan pernah memberi hak `admin` berdasarkan email dari browser. Role ditentukan dari dokumen `userProfiles/{uid}` yang dibuat admin.
- Rules paket ini memberi hak baca kepada staf dan hak tulis hanya kepada admin. Sesuaikan rules secara hati-hati ketika modul operasional dibangun; uji rules sebelum menyimpan data nyata.
- Aktifkan Firebase App Check setelah alur aplikasi stabil, atur notifikasi anggaran, monitoring, backup/ekspor berkala, dan prosedur pemulihan.
- Karena data mencakup data anak/santri, tetapkan kebijakan akses minimum, persetujuan wali, retensi, audit, dan prosedur insiden sebelum produksi.

## 7. Logo dan domain

Letakkan logo resmi di `public/logo-darul-hikam.png`, lalu ganti monogram `DH` pada halaman login dan sidebar dengan komponen gambar. Domain kustom dapat dihubungkan dari Cloudflare Pages → Custom domains. Domain perlu ditambahkan juga ke Firebase Authentication → Authorized domains.

## 8. Troubleshooting singkat

- `auth/unauthorized-domain`: tambahkan hostname persis ke Authorized domains Firebase.
- `auth/operation-not-allowed`: aktifkan provider Email/Password atau Google.
- `Missing or insufficient permissions`: cek dokumen `userProfiles/{uid}`, nilai `role`, dan Firestore Rules.
- Login berhasil tapi kembali ke login: pastikan document ID profil sama persis dengan UID Authentication dan role bernilai `admin` atau `pengurus`.
- Google popup ditolak browser: izinkan popup atau coba browser lain.

## Referensi resmi

- Firebase Auth Web: https://firebase.google.com/docs/auth/web/start
- Google sign-in: https://firebase.google.com/docs/auth/web/google-signin
- Firestore Security Rules: https://firebase.google.com/docs/firestore/security/get-started
- Cloudflare Pages static Next.js: https://developers.cloudflare.com/pages/framework-guides/nextjs/deploy-a-static-nextjs-site/
