# Deployment: Cloudflare Pages + Render API

This project keeps the existing Express API intact on Render and serves the Vite frontend on Cloudflare Pages. Cloudflare Pages Functions proxies `/api/*` to the Render service, so the frontend keeps using its existing same-origin API URLs.

## 1. Deploy the backend on Render
1. Push this repository to GitHub.
2. In Render, create a Blueprint and select this repository (it detects `render.yaml`).
3. Wait for the service `darul-hikam-api` to deploy.
4. Copy its public URL, e.g. `https://darul-hikam-api.onrender.com`.
5. Check `https://YOUR-RENDER-URL/api/health` returns JSON with `status: ok`.

## 2. Deploy the frontend on Cloudflare Pages
1. Create a Pages project connected to the same GitHub repository.
2. Root directory: `App-home-adminpkbm` (if the repository contains the project folder).
3. Build command: `npm run build:web`.
4. Build output directory: `dist`.
5. Add environment variable `BACKEND_ORIGIN` with the exact Render service URL, without a trailing slash.
6. Deploy. The included Pages Function forwards `/api/*` to Render.

## Notes
- Do not deploy this app as static-only without the Pages Function and backend service; the Express routes are required.
- Apps Script is the AI provider. Keep its Gemini key in Apps Script Script Properties; do not add it to GitHub or Cloudflare.
- The first request after inactivity on Render's free tier may be slow while the service wakes up.
- Firebase authentication and Firestore remain in the frontend as in the source project. Configure the deployed domain in Firebase Authentication's authorized domains if required.
- This package has not been deployed to your accounts or live-tested against Firebase/Apps Script. Verify both `/api/health` and one AI generation after deployment.
