# Penerimaan Akun Guru — Cloudflare Pages

Perubahan ini menambahkan halaman Penerimaan Akun yang mengambil daftar akun langsung dari Firebase Authentication, bukan hanya dari koleksi `user_approvals`.

## Yang berubah
- Menu sidebar `Kelola Hak Akses` diganti label menjadi `Penerimaan Akun`.
- Halaman memakai `src/components/AktivasiAkunMenu.tsx`.
- Halaman memanggil endpoint `/api/admin/accounts`.
- Cloudflare Pages Function berada di `functions/api/admin/accounts.js`.
- Saat admin mengaktifkan akun, backend membuat/memperbarui `user_approvals/{UID}` menjadi `AKTIF`.
- Saat admin menonaktifkan akun, backend mengubah status menjadi `NON AKTIF`.
- Akun `abishaqdaf@gmail.com` selalu ditampilkan sebagai Admin Utama dan tidak bisa dinonaktifkan dari halaman ini.

## PENTING: siapkan kredensial backend
Daftar semua akun Authentication tidak bisa dibaca aman dari browser. Backend membutuhkan Service Account Firebase. Jangan masukkan private key ke file frontend, GitHub, atau chat.

1. Buka Google Cloud Console untuk project `darulhikam-c9ec7`.
2. Buka IAM & Admin → Service Accounts.
3. Pilih/buat service account khusus untuk halaman penerimaan akun.
4. Berikan role:
   - Firebase Authentication Admin (`roles/firebaseauth.admin`)
   - Cloud Datastore User (`roles/datastore.user`)
5. Buat key JSON dan unduh file-nya. Simpan aman di komputer.
6. Di Cloudflare Pages project yang meng-host aplikasi, buka Settings → Variables and Secrets → Add.
7. Buat variable bertipe **Secret**:
   - Name: `FIREBASE_SERVICE_ACCOUNT_JSON`
   - Value: seluruh isi file JSON service account (tempel utuh).
8. Pastikan secret dipasang untuk Production. Pasang juga untuk Preview bila ingin mengetes Preview.
9. Deploy ulang aplikasi.

Jangan pernah menambahkan file service account JSON ke ZIP/repository.

## Pengaturan build Cloudflare Pages
- Root directory harus menunjuk folder yang berisi `package.json`, `src/`, dan `functions/`.
- Build command: `npm run build`
- Build output directory: `dist`
- Folder `functions/` harus berada di root yang sama dengan `package.json`.

## Cara kerja
- Endpoint memverifikasi Firebase ID token pemanggil melalui Firebase Authentication.
- Hanya email `abishaqdaf@gmail.com` yang dapat membaca daftar dan mengubah status.
- Endpoint menggunakan Service Account hanya di sisi server untuk membaca Firebase Authentication dan menulis Firestore.
- Status persetujuan disimpan pada `user_approvals/{UID}`, sesuai dengan fungsi pemeriksaan akses di `src/lib/firebase.ts`.

## Catatan
Akun yang sudah ada di Firebase Authentication akan tampil sebagai `MENUNGGU` jika belum memiliki dokumen `user_approvals/{UID}`. Ini tidak mengubah atau menghapus akun Authentication. Setelah admin menekan Aktifkan, dokumen approval dibuat dengan status `AKTIF`.
