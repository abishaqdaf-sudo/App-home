# Panduan Deployment PKBM Darul Hikam — Tahap 4

Panduan ini menyiapkan website untuk dipasang ke akun GitHub, Render, Cloudflare Pages, dan Firebase milik pemilik proyek. File ZIP ini **belum** otomatis terhubung atau ter-deploy ke akun-akun tersebut.

## A. Siapkan GitHub

1. Buat repository baru, misalnya `pkbm-darul-hikam`.
2. Ekstrak ZIP ini di komputer.
3. Buka folder `App-home-adminpkbm`.
4. Upload **isi folder tersebut** ke root repository GitHub (jangan membuat folder `App-home-adminpkbm/App-home-adminpkbm`).
5. Pastikan `package.json`, `render.yaml`, `server.ts`, `server-app.ts`, `src/`, dan `functions/` terlihat langsung di halaman utama repository.

## B. Deploy backend di Render

1. Masuk Render dan pilih **New > Blueprint**.
2. Hubungkan repository GitHub tadi. Render akan membaca `render.yaml`.
3. Pastikan service bernama `darul-hikam-api` dibuat.
4. Setelah deploy selesai, buka **Environment** dan pastikan:
   - `NODE_ENV` = `production`
   - `APPS_SCRIPT_URL` = URL deployment Apps Script milik proyek ini
5. Tunggu status service menjadi **Live**.
6. Uji alamat `https://ALAMAT-RENDER/api/health`.

Hasil yang diharapkan berupa JSON dengan `status` bernilai `ok`. Simpan alamat Render tanpa garis miring di akhir; alamat ini dipakai pada Cloudflare.

## C. Deploy frontend di Cloudflare Pages

1. Buka Cloudflare Dashboard > **Workers & Pages** > **Create** > **Pages** > Connect to Git.
2. Pilih repository yang sama.
3. Framework preset: **Vite** (atau None jika Vite tidak muncul).
4. Root directory: `/` karena isi folder proyek sudah berada di root repository.
5. Build command: `npm run build:web`.
6. Build output directory: `dist`.
7. Tambahkan environment variable untuk Production:
   - Name: `BACKEND_ORIGIN`
   - Value: alamat Render, contoh `https://darul-hikam-api.onrender.com` (tanpa `/` di akhir).
8. Simpan lalu deploy.

Folder `functions/api/[[path]].ts` meneruskan permintaan `/api/*` dari website ke backend Render. Jangan menghapus folder `functions`.

## D. Hubungkan domain Cloudflare ke Firebase

Setelah alamat Pages tersedia:

1. Buka Firebase Console proyek `adminpkbm-54583`.
2. Authentication > Settings > Authorized domains.
3. Tambahkan domain Pages, misalnya `nama-proyek.pages.dev`.
4. Pastikan provider **Google** dan **Email/Password** aktif.
5. Firestore Database > Rules: salin isi file `firestore.rules`, lalu tekan **Publish**.
6. Login pertama Admin Utama menggunakan `abishaqdaf@gmail.com`; pastikan email sudah terverifikasi.

Jangan mengganti project ID ke proyek Firebase lain. Jangan memakai aturan Firestore dari website referensi.

## E. Uji setelah deployment

Lakukan berurutan:

1. Buka domain Pages dan pastikan halaman login tampil.
2. Login sebagai Admin Utama.
3. Daftarkan akun anggota percobaan dengan email lain.
4. Pastikan anggota melihat status menunggu persetujuan dan belum bisa membuka dashboard.
5. Dari akun Admin, setujui permintaan anggota.
6. Login anggota dan pastikan dashboard dapat dibuka.
7. Nonaktifkan anggota dari panel Admin; pastikan akses data tertutup.
8. Aktifkan kembali jika diperlukan.
9. Uji satu fitur AI. Jika gagal, periksa `BACKEND_ORIGIN`, status Render, `APPS_SCRIPT_URL`, dan Script Properties `GOOGLE_API_KEY` di Apps Script.

## F. Catatan keamanan

- Kunci Gemini `GOOGLE_API_KEY` hanya disimpan di Apps Script > Project Settings > Script Properties.
- Jangan memasukkan API Secret atau kunci Gemini ke HTML, React, GitHub, atau variabel `VITE_*`.
- Firebase `apiKey` pada konfigurasi web adalah identifier konfigurasi klien; keamanan data tetap harus ditegakkan oleh Firebase Authentication dan Firestore Rules.
- Jangan pernah membagikan password akun Admin atau token login.

## Status verifikasi

Pemeriksaan pada paket ini hanya mencakup struktur konfigurasi dan kecocokan jalur API secara statis. Deployment ke akun GitHub/Render/Cloudflare/Firebase, proses build di server, login langsung, dan generasi AI belum dapat dinyatakan berhasil sebelum langkah uji di atas dijalankan.
