const { onCall, HttpsError } = require("firebase-functions/v2/https");
const { defineString } = require("firebase-functions/params");
const admin = require("firebase-admin");

admin.initializeApp();

// UID Admin Utama disimpan sebagai parameter server saat deployment.
// Jangan memindahkan nilai ini ke HTML/browser.
const ADMIN_UTAMA_UID = defineString("ADMIN_UTAMA_UID");

exports.setAdminUtama = onCall(async (request) => {
  if (!request.auth) {
    throw new HttpsError("unauthenticated", "Silakan login terlebih dahulu.");
  }

  const configuredUid = ADMIN_UTAMA_UID.value();
  if (!configuredUid || request.auth.uid !== configuredUid) {
    throw new HttpsError("permission-denied", "Akun ini tidak diizinkan menjadi Admin Utama.");
  }

  // Custom claim disetel di server, bukan oleh browser.
  await admin.auth().setCustomUserClaims(request.auth.uid, {
    role: "admin_utama"
  });

  return {
    success: true,
    message: "Hak Admin Utama SIDH berhasil dipasang. Silakan logout lalu login kembali."
  };
});
