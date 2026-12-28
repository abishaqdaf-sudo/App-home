# Integrasi Asisten AI Darul Hikam

Semua endpoint AI pada `server-app.ts` kini meneruskan prompt ke Google Apps Script Web App yang telah diberikan pengguna. Kontrak endpoint aplikasi dipertahankan; respons `{reply: "..."}` dipetakan ke format teks internal yang dipakai generator.

## Konfigurasi

- `APPS_SCRIPT_URL` (opsional): URL deployment Apps Script. Jika tidak diisi, aplikasi memakai URL deployment yang telah diberikan.
- Kunci Gemini tetap disimpan di **Apps Script > Project Settings > Script Properties** dengan nama `GOOGLE_API_KEY`.
- Jangan menaruh API key di HTML, GitHub, atau Cloudflare environment variable.

## Penting

- Proxy berjalan di server (`server-app.ts`), bukan browser, sehingga browser tidak perlu memanggil Apps Script lintas-domain secara langsung.
- Apps Script saat ini menerima `{prompt}` dan mengembalikan `{reply}`. Kode juga mengenali respons `{response}` atau `{text}`.
- Jalur ini mengirim teks prompt. Fitur AI yang memerlukan unggahan gambar/binary langsung perlu dukungan tambahan pada Apps Script.
- Paket ini belum menjadi paket Cloudflare Pages statis siap-deploy: Express backend masih perlu dipindahkan ke Pages Functions/Workers sebelum deployment Cloudflare Pages. Jangan deploy sebagai static-only sebelum migrasi backend tersebut selesai.
