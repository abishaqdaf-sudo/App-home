# Login dan Hak Akses — Guru AI PKBM Darul Hikam

## Firebase yang dipakai
- Project ID: `adminpkbm-54583`
- Auth domain: `adminpkbm-54583.firebaseapp.com`
- Firestore database: `(default)`
- Admin Utama: `abishaqdaf@gmail.com`

Konfigurasi Firebase pada `src/lib/firebase.ts` dan `firebase-applet-config.json` diselaraskan ke proyek tersebut. Jangan mengganti konfigurasi ini dengan proyek Firebase lain.

## Alur Admin Utama
1. Masuk dengan akun `abishaqdaf@gmail.com`.
2. Pastikan email Admin sudah diverifikasi di Firebase Authentication.
3. Admin langsung mendapat akses Admin Utama setelah token diperbarui.
4. Panel **Permintaan Anggota** membaca koleksi `darul_hikam_access_requests`.

## Alur anggota baru
1. Anggota memilih **Daftar** lalu mengisi nama, Gmail, kata sandi, dan jabatan yang diminta; atau memilih **Lanjutkan dengan Google/Gmail**.
2. Aplikasi membuat dokumen `darul_hikam_access_requests/{uid}` dengan field `uid`, `email`, `nama`, `jabatan`, `status: "menunggu"`, `createdAt`, dan `updatedAt`.
3. Anggota yang masuk memakai akun yang sudah ada tetapi belum punya dokumen permohonan akan dibuatkan permohonan secara otomatis (nama dari profil Google atau bagian awal email, jabatan awal Guru).
4. Login ulang tidak mengubah permohonan `ditolak` menjadi `menunggu`.
5. Anggota tidak dapat membuka dashboard sebelum status berubah menjadi `disetujui`.

## Persetujuan Admin
1. Admin membuka **Permintaan Anggota**.
2. Admin memilih **Setujui**, menetapkan jabatan, atau memilih **Tolak**.
3. Persetujuan mengubah dokumen permohonan menjadi `status: "disetujui"` dan memperbarui `jabatan`.
4. Status ini juga menjadi sumber otorisasi akses subkoleksi data aplikasi.

## Struktur data hak akses
`darul_hikam_access_requests/{uid}`:
- `uid`: UID Firebase Authentication.
- `email`: email akun anggota.
- `nama`: nama lengkap.
- `jabatan`: jabatan yang diminta/ditetapkan.
- `status`: `menunggu`, `disetujui`, atau `ditolak`.

## Pemasangan
1. Pastikan provider Email/Password dan Google aktif di Firebase Authentication.
2. Tambahkan domain aplikasi pada Authentication → Settings → Authorized domains.
3. Firestore Database → Rules: salin isi file `firestore.rules`, lalu klik **Publish**.
4. Deploy ulang aplikasi.
5. Uji dengan akun Admin Utama, lalu keluar dan uji dengan Gmail anggota lain.

## Catatan
- Rules mengizinkan Admin berdasarkan email `abishaqdaf@gmail.com`, mengikuti aturan yang Anda kirim.
- Pengajuan anggota hanya membaca/menulis koleksi `darul_hikam_access_requests`; kode tidak lagi memakai `access_requests` atau mewajibkan dokumen `users/{uid}` untuk memutuskan status pengajuan. Aturan baca memakai ID dokumen (`reqId == UID`) agar anggota dapat memeriksa statusnya sendiri, termasuk ketika dokumen permohonan belum dibuat.
- Aturan `firestore.rules` juga mempertahankan akses per UID ke subkoleksi aplikasi setelah status permohonan `disetujui`.
- ZIP ini belum diuji terhadap proyek Firebase live. Build perlu dijalankan sebelum deploy.
