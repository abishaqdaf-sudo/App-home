# Portal Wali Santri Darul Hikam

Portal terpisah dan read-only untuk wali. Firebase config diambil dari `firebase-applet-config.json` dan cocok dengan project `pkbm-admin`.

## Cara data absensi sampai ke wali
1. Guru menyimpan absensi di web induk (`users/{uid}/log_absensi`).
2. Web induk otomatis menyalinnya ke `wali_absensi`.
3. Admin menyetujui wali; `wali_links/{uid wali}` berisi NISN anak dibuat otomatis.
4. Portal wali menampilkan absensi sesuai NISN tersebut.

Tidak memakai Cloud Functions. Rules ada di `firestore.rules` pada web induk.

## Menjalankan
`npm install` lalu `npm run dev`; hasil `npm run build` (folder `dist`) di-deploy ke hosting statis.
