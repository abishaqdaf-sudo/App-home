import firebaseConfig from "../../../firebase-applet-config.json";

const PROJECT_ID = firebaseConfig.projectId;
const WEB_API_KEY = firebaseConfig.apiKey;
const ADMIN_EMAIL = "abishaqdaf@gmail.com";
const OAUTH_URL = "https://oauth2.googleapis.com/token";
let cachedAccessToken = null;
let cachedAccessTokenExpiry = 0;

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store" },
  });
}

function base64url(input) {
  const bytes = typeof input === "string" ? new TextEncoder().encode(input) : new Uint8Array(input);
  let binary = "";
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/g, "");
}

function pemToArrayBuffer(pem) {
  const body = pem.replace(/-----BEGIN PRIVATE KEY-----/g, "").replace(/-----END PRIVATE KEY-----/g, "").replace(/\s/g, "");
  const binary = atob(body);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

async function getGoogleAccessToken(env) {
  if (cachedAccessToken && Date.now() < cachedAccessTokenExpiry - 60000) return cachedAccessToken;
  if (!env.FIREBASE_SERVICE_ACCOUNT_JSON) throw new Error("Secret FIREBASE_SERVICE_ACCOUNT_JSON belum dipasang di Cloudflare.");
  const sa = JSON.parse(env.FIREBASE_SERVICE_ACCOUNT_JSON);
  if (sa.project_id !== PROJECT_ID) throw new Error(`Service account milik proyek ${sa.project_id}, seharusnya ${PROJECT_ID}. Ganti secret di Cloudflare.`);
  if (!sa.client_email || !sa.private_key) throw new Error("Isi service account tidak lengkap.");
  const now = Math.floor(Date.now() / 1000);
  const header = base64url(JSON.stringify({ alg: "RS256", typ: "JWT" }));
  const claims = base64url(JSON.stringify({
    iss: sa.client_email,
    scope: "https://www.googleapis.com/auth/identitytoolkit https://www.googleapis.com/auth/datastore",
    aud: OAUTH_URL,
    iat: now,
    exp: now + 3600,
  }));
  const unsigned = `${header}.${claims}`;
  const key = await crypto.subtle.importKey(
    "pkcs8",
    pemToArrayBuffer(sa.private_key),
    { name: "RSASSA-PKCS1-v1_5", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const signature = await crypto.subtle.sign("RSASSA-PKCS1-v1_5", key, new TextEncoder().encode(unsigned));
  const assertion = `${unsigned}.${base64url(signature)}`;
  const tokenResponse = await fetch(OAUTH_URL, {
    method: "POST",
    headers: { "content-type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
      assertion,
    }),
  });
  const tokenData = await tokenResponse.json();
  if (!tokenResponse.ok || !tokenData.access_token) {
    throw new Error(tokenData.error_description || tokenData.error || "Gagal memperoleh token Google.");
  }
  cachedAccessToken = tokenData.access_token;
  cachedAccessTokenExpiry = Date.now() + (Number(tokenData.expires_in) || 3600) * 1000;
  return cachedAccessToken;
}

async function verifyAdmin(request) {
  const authHeader = request.headers.get("authorization") || "";
  const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
  if (!idToken) return null;

  const response = await fetch(`https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${WEB_API_KEY}`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ idToken }),
  });
  if (!response.ok) return null;
  const data = await response.json();
  const user = data.users?.[0];
  if (!user || String(user.email || "").toLowerCase() !== ADMIN_EMAIL || user.emailVerified !== true) return null;
  return user;
}

function firestoreValue(value) {
  if (value === null || value === undefined) return { nullValue: null };
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") return Number.isInteger(value) ? { integerValue: String(value) } : { doubleValue: value };
  return { stringValue: String(value) };
}

function decodeFirestoreFields(fields = {}) {
  const result = {};
  for (const [key, value] of Object.entries(fields)) {
    if ("stringValue" in value) result[key] = value.stringValue;
    else if ("integerValue" in value) result[key] = Number(value.integerValue);
    else if ("doubleValue" in value) result[key] = value.doubleValue;
    else if ("booleanValue" in value) result[key] = value.booleanValue;
    else if ("timestampValue" in value) result[key] = value.timestampValue;
    else if ("nullValue" in value) result[key] = null;
  }
  return result;
}

async function getApproval(accessToken, uid) {
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents/user_approvals/${encodeURIComponent(uid)}`;
  const response = await fetch(url, { headers: { authorization: `Bearer ${accessToken}` } });
  if (response.status === 404) return null;
  if (!response.ok) throw new Error(`Gagal membaca status akun (${response.status}).`);
  const doc = await response.json();
  return decodeFirestoreFields(doc.fields || {});
}

async function saveApproval(accessToken, account, status, previous = {}) {
  const uid = account.localId;
  const fields = {
    id: firestoreValue(uid),
    email: firestoreValue(String(account.email || "").toLowerCase()),
    name: firestoreValue(account.displayName || account.email || "Pengguna"),
    photoURL: firestoreValue(account.photoUrl || ""),
    role: firestoreValue(previous.role || "Guru"),
    reason: firestoreValue(previous.reason || ""),
    status: firestoreValue(status),
    requestedAt: firestoreValue(previous.requestedAt || Date.now()),
    updatedAt: firestoreValue(Date.now()),
  };
  const url = `https://firestore.googleapis.com/v1/projects/${PROJECT_ID}/databases/(default)/documents:commit`;
  const response = await fetch(url, {
    method: "POST",
    headers: { authorization: `Bearer ${accessToken}`, "content-type": "application/json" },
    body: JSON.stringify({
      writes: [{
        update: {
          name: `projects/${PROJECT_ID}/databases/(default)/documents/user_approvals/${uid}`,
          fields,
        },
      }],
    }),
  });
  if (!response.ok) {
    const details = await response.text();
    throw new Error(`Gagal menyimpan status ke Firestore: ${details.slice(0, 300)}`);
  }
}

async function listAllAuthUsers(accessToken) {
  const all = [];
  let pageToken = "";
  do {
    const url = new URL(`https://identitytoolkit.googleapis.com/v1/projects/${PROJECT_ID}/accounts:batchGet`);
    url.searchParams.set("maxResults", "1000");
    if (pageToken) url.searchParams.set("pageToken", pageToken);
    const response = await fetch(url, { headers: { authorization: `Bearer ${accessToken}` } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error?.message || "Gagal mengambil daftar Firebase Authentication.");
    all.push(...(data.users || []));
    pageToken = data.nextPageToken || "";
  } while (pageToken);
  return all;
}

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method === "OPTIONS") {
    return new Response(null, { status: 204, headers: { "access-control-allow-origin": "*", "access-control-allow-methods": "GET, PATCH, OPTIONS", "access-control-allow-headers": "authorization, content-type" } });
  }
  if (request.method !== "GET" && request.method !== "PATCH") return json({ error: "Method tidak diizinkan." }, 405);

  try {
    const admin = await verifyAdmin(request);
    if (!admin) return json({ error: "Hanya admin utama terverifikasi yang boleh mengelola akun." }, 403);

    const accessToken = await getGoogleAccessToken(env);

    if (request.method === "GET") {
      const users = await listAllAuthUsers(accessToken);
      const accounts = await Promise.all(users.map(async (user) => {
        const approval = await getApproval(accessToken, user.localId);
        const isAdmin = String(user.email || "").toLowerCase() === ADMIN_EMAIL;
        return {
          uid: user.localId,
          email: user.email || "",
          name: user.displayName || "",
          photoURL: user.photoUrl || "",
          createdAt: user.createdAt ? Number(user.createdAt) : null,
          lastLoginAt: user.lastLoginAt ? Number(user.lastLoginAt) : null,
          status: isAdmin ? "AKTIF" : (approval?.status || "MENUNGGU"),
          role: isAdmin ? "Admin Utama" : (approval?.role || "Guru"),
          isAdmin,
        };
      }));
      accounts.sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));
      return json({ accounts, total: accounts.length });
    }

    const body = await request.json();
    const uid = String(body.uid || "");
    const status = String(body.status || "");
    if (!uid || !["AKTIF", "NON AKTIF"].includes(status)) return json({ error: "UID atau status tidak valid." }, 400);

    const users = await listAllAuthUsers(accessToken);
    const account = users.find((user) => user.localId === uid);
    if (!account) return json({ error: "Akun tidak ditemukan di Firebase Authentication." }, 404);
    if (String(account.email || "").toLowerCase() === ADMIN_EMAIL) return json({ error: "Akun admin utama tidak dapat dinonaktifkan." }, 400);

    const previous = await getApproval(accessToken, uid) || {};
    await saveApproval(accessToken, account, status, previous);
    return json({ success: true, uid, status });
  } catch (error) {
    return json({ error: error?.message || "Terjadi kesalahan pada server." }, 500);
  }
}
