const PROJECT_ID = "sidh-69300";
const ADMIN_UTAMA_UID = "5O2EbwqqNZdhkCrpO01pIfbkEhl1";
const JWKS_URL = "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com";

function b64url(input) {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - normalized.length % 4) % 4);
  return Uint8Array.from(atob(padded), c => c.charCodeAt(0));
}
function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store"
    }
  });
}
async function verifyFirebaseToken(token) {
  const parts = token.split(".");
  if (parts.length !== 3) throw new Error("Token login tidak valid.");
  const header = JSON.parse(new TextDecoder().decode(b64url(parts[0])));
  const claims = JSON.parse(new TextDecoder().decode(b64url(parts[1])));
  const now = Math.floor(Date.now() / 1000);
  if (
    header.alg !== "RS256" || !header.kid ||
    claims.aud !== PROJECT_ID ||
    claims.iss !== `https://securetoken.google.com/${PROJECT_ID}` ||
    !claims.sub || claims.sub.length > 128 ||
    claims.exp <= now || claims.iat > now + 60 || claims.auth_time > now
  ) throw new Error("Sesi Firebase tidak valid atau sudah kedaluwarsa.");

  const keysResponse = await fetch(JWKS_URL, { cf: { cacheTtl: 3600, cacheEverything: true } });
  if (!keysResponse.ok) throw new Error("Tidak dapat memverifikasi sesi Firebase.");
  const keys = await keysResponse.json();
  const jwk = keys.keys.find(k => k.kid === header.kid);
  if (!jwk) throw new Error("Kunci verifikasi Firebase tidak ditemukan.");
  const key = await crypto.subtle.importKey(
    "jwk", jwk, { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" }, false, ["verify"]
  );
  const signed = new TextEncoder().encode(`${parts[0]}.${parts[1]}`);
  const valid = await crypto.subtle.verify("RSASSA-PKCS1-v1_5", key, b64url(parts[2]), signed);
  if (!valid) throw new Error("Tanda tangan sesi Firebase tidak valid.");
  return claims;
}
async function authorizeUser(claims, authorization) {
  if (claims.sub === ADMIN_UTAMA_UID) return true;
  const profileUrl = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/users/${encodeURIComponent(claims.sub)}`;
  const response = await fetch(profileUrl, { headers: { Authorization: authorization } });
  if (!response.ok) return false;
  const profile = await response.json();
  const fields = profile.fields || {};
  return fields.status?.stringValue === "active" && fields.role?.stringValue === "Bendahara";
}
export async function onRequestPost({ request, env }) {
  try {
    if (!env.FONNTE_TOKEN) {
      return json({ ok: false, error: "Secret FONNTE_TOKEN belum dipasang pada proyek Cloudflare Pages SIDH." }, 503);
    }
    const authorization = request.headers.get("Authorization") || "";
    if (!authorization.startsWith("Bearer ")) return json({ ok: false, error: "Login diperlukan." }, 401);
    const claims = await verifyFirebaseToken(authorization.slice(7));
    if (!(await authorizeUser(claims, authorization))) {
      return json({ ok: false, error: "Hanya Admin Utama atau Bendahara aktif yang dapat mengirim WhatsApp." }, 403);
    }
    const body = await request.json();
    const target = String(body.target || "").trim();
    const message = String(body.message || "").trim();
    if (!target || target.length > 30 || !/^[+0-9\s()-]+$/.test(target)) {
      return json({ ok: false, error: "Nomor tujuan tidak valid." }, 400);
    }
    if (!message || message.length > 5000) {
      return json({ ok: false, error: "Pesan wajib diisi dan maksimal 5.000 karakter." }, 400);
    }
    const response = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: { Authorization: env.FONNTE_TOKEN, "Content-Type": "application/json" },
      body: JSON.stringify({ target: target.replace(/[\s()-]/g, ""), message, countryCode: "62" })
    });
    const result = await response.json().catch(() => ({}));
    if (!response.ok || result.status === false) {
      return json({ ok: false, error: result.reason || result.detail || "Fonnte menolak permintaan pengiriman.", provider: result }, 502);
    }
    return json({ ok: true, provider: result });
  } catch (error) {
    return json({ ok: false, error: error.message || "Kesalahan server." }, 500);
  }
}
