# SIDH — mode gratis Firebase (tanpa Cloud Functions)

Paket ini menyesuaikan SIDH agar memakai koleksi `rapor_users` dan tidak memerlukan Cloud Functions / paket Blaze.

## File
- `index.html`: login dan dashboard SIDH; profil pengguna dibaca/dibuat di `rapor_users/{uid}`.
- `firestore.rules`: hak Admin Utama ditegakkan oleh Firestore Rules berdasarkan UID tetap.
- `firebase.json`: contoh konfigurasi Firestore Rules untuk Firebase CLI.

## Admin Utama
UID yang diizinkan:
`5O2EbwqqNZdhkCrpO01pIfbkEhl1`

Di `rapor_users/{UID}` pastikan dokumen berisi:
- `uid` (string): UID yang sama
- `nama` (string): nama admin
- `email` (string): email akun Firebase
- `role` (string): `admin_utama`
- `status` (string): `aktif`
- `createdAt` (string atau timestamp)

Keamanan penting: hak admin sesungguhnya ditentukan oleh UID dalam Firestore Rules, bukan oleh field `role` yang dapat diedit dari browser. Jangan mengubah UID di Rules kecuali memang ingin memindahkan Admin Utama.

## Pemasangan
1. Ganti `index.html` di branch `sistem` dengan file dari paket ini.
2. Ganti Rules Firestore dengan `firestore.rules` ini, lalu Publish.
3. Cloud Functions dan GitHub Actions deployment tidak diperlukan untuk konfigurasi gratis ini; hapus workflow `deploy-functions.yml` dan folder `functions` lama jika memang hanya dipakai untuk fungsi Admin Utama.
4. Login ulang dan uji akses.

Catatan: rules operasional saat ini memberi akses penuh hanya kepada Admin Utama. Akses Operator/Pengajar/Pegawai perlu ditambahkan kemudian dengan aturan yang spesifik. Dashboard menu lainnya masih berupa kerangka/prototipe.
