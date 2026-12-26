# PKBM Darul Hikam — Website Mandiri

Aplikasi web berbasis React + Vite, Firebase Authentication/Firestore, Express API, dan proxy Cloudflare Pages Functions.

## Mulai lokal

```bash
npm install
npm run dev
```

## Build frontend

```bash
npm run build:web
```

## Deployment

Ikuti panduan lengkap di [`DEPLOY-TAHAP-4.md`](./DEPLOY-TAHAP-4.md). Untuk Cloudflare Pages + Render, pertahankan folder `functions/` dan konfigurasi `render.yaml`.

**Penting:** paket belum otomatis ter-deploy ke akun pengguna. Build dan pengujian langsung harus dilakukan setelah dependensi dipasang dan layanan dikonfigurasi.
