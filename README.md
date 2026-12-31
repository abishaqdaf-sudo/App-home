# Aplikasi Wali Santri Darul Hikam — prototipe integrasi

Aplikasi terpisah yang memakai konfigurasi Firebase yang sama dengan ZIP Admin PKBM yang diterima (`darulhikam-c9ec7`).

## Jalankan
1. `npm install`
2. `npm run dev`
3. Untuk produksi: `npm run build` lalu deploy folder `dist` ke Cloudflare Pages.

## Penting sebelum dipakai nyata
- Admin menyetujui permohonan setelah memverifikasi NISN dan hubungan wali-anak secara manual.
- Aturan Firestore tambahan ada di `firestore-rules-wali-snippet.rules`; gabungkan ke rules proyek setelah review.
- Perubahan Admin PKBM menambahkan salinan absensi ke `guardian_attendance`; data lama tidak otomatis dipublikasikan. Absensi baru dan perubahan setelah patch akan disinkronkan.
- Aplikasi ini masih prototipe: alur pengajuan NISN untuk wali yang sudah login perlu menggunakan halaman ajukan (tombol tersedia setelah login jika belum ada anak); admin harus memeriksa identitas sebelum menyetujui.
- Jangan deploy sebelum menerapkan rules dan menguji akun guru, wali, dan admin pada Firebase Emulator / proyek uji.
