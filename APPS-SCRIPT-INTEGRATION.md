# Integrasi Asisten AI melalui Google Apps Script

Aplikasi meneruskan seluruh permintaan AI dari endpoint server ke Google Apps Script Web App berikut:

`https://script.google.com/macros/s/AKfycbyPEvodsHB2gaWcLNftnM4vqDfYF0JPKdbPYWMNAe_gmWr3NOtkJhn1g3KiJIYadgTDoQ/exec`

## Cara kerja

- Frontend tetap memanggil endpoint internal `/api/ai/...`; URL Apps Script dan rahasia tidak ditaruh di browser.
- `server-app.ts` mengirim prompt dengan HTTP POST JSON: `{"prompt":"..."}`.
- Server membaca jawaban dari properti `reply`, `response`, `text`, atau `output`.
- Jika POST tidak tersedia, server mencoba GET (`doGet(e)`) dengan parameter `prompt` dan `action=generate`.
- Format internal server tetap `{ text: ... }`, sehingga komponen generator dan chat lama tidak perlu dirombak.
- Endpoint `/api/ai/health` menguji apakah deployment Apps Script merespons GET (`doGet`).

## Konfigurasi

Opsional, atur environment variable server:

`APPS_SCRIPT_URL=https://script.google.com/macros/s/AKfycbyPEvodsHB2gaWcLNftnM4vqDfYF0JPKdbPYWMNAe_gmWr3NOtkJhn1g3KiJIYadgTDoQ/exec`

Kunci Gemini tetap disimpan di Apps Script > Project Settings > Script Properties, bukan di frontend atau GitHub.

## Catatan doGet / doPost dan reply

Aplikasi sudah memiliki adapter untuk `doGet` dan `doPost` serta beberapa nama field jawaban. Namun, URL deployment saja tidak memberi akses untuk mengedit kode sumber Apps Script yang tersimpan di akun Google. Jika fungsi `doGet(e)` atau `doPost(e)` pada project Apps Script perlu diubah, buka project sumber Apps Script dan sesuaikan deployment. Kontrak yang didukung:

- `doPost(e)` menerima JSON dengan field `prompt`.
- `doGet(e)` menerima query parameter `prompt` dan `action`.
- Keduanya sebaiknya mengembalikan JSON seperti `{"reply":"Jawaban AI..."}`.

## Batasan

Permintaan yang berasal dari data multimodal akan diratakan menjadi teks sebelum dikirim. Endpoint Apps Script yang sekarang didokumentasikan menerima prompt teks; unggahan gambar/binary tidak diteruskan sebagai file.
