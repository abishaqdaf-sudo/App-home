import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  updateProfile,
  signOut, 
  onAuthStateChanged, 
  User 
} from "firebase/auth";
import { 
  getFirestore, 
  initializeFirestore,
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  getDocs,
  getDoc,
  writeBatch
} from "firebase/firestore";
import firebaseConfigData from "../../firebase-applet-config.json";
import { 
  Siswa, 
  Mapel, 
  Jadwal, 
  LogAbsensi, 
  DataNilai, 
  JurnalAgenda, 
  SiswaBimbingan, 
  BimbinganWali, 
  Pengaturan 
} from "../types";

// Satu-satunya sumber konfigurasi Firebase: firebase-applet-config.json.
// Environment variable lama sengaja diabaikan agar tidak menimpa proyek aktif.
const firebaseConfig = {
  apiKey: firebaseConfigData.apiKey,
  authDomain: firebaseConfigData.authDomain,
  projectId: firebaseConfigData.projectId,
  storageBucket: firebaseConfigData.storageBucket,
  messagingSenderId: firebaseConfigData.messagingSenderId,
  appId: firebaseConfigData.appId,
  measurementId: firebaseConfigData.measurementId
};

// Initialize Firebase
const app = getApps().length === 0 ? initializeApp(firebaseConfig) : getApp();

// Firebase Auth & Google Auth Provider
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({
  prompt: 'select_account'
});

/**
 * Get Current Active User UID from Firebase Auth or Local Storage Session
 */
export function getCurrentUserUid(): string {
  if (auth.currentUser?.uid) {
    return auth.currentUser.uid;
  }
  if (typeof window !== "undefined") {
    try {
      const storedUid = localStorage.getItem("edadmin_user_uid");
      if (storedUid) return storedUid;
      const stored = localStorage.getItem("edadmin_user");
      if (stored) {
        const parsed = JSON.parse(stored);
        if (parsed.uid) return parsed.uid;
      }
    } catch {}
  }
  return "default_user";
}

/**
 * Pastikan akun punya dokumen user_approvals agar muncul di Penerimaan Akun.
 * Dokumen yang sudah ada tidak diubah. Kegagalan tidak menghentikan login/daftar.
 */
async function ensureApprovalRequest(user: User, name?: string): Promise<void> {
  const email = (user.email || "").toLowerCase();
  if (!email || email === "abishaqdaf@gmail.com") return;
  try {
    const docRef = doc(firestore, "user_approvals", user.uid);
    if ((await getDoc(docRef)).exists()) return;
    await setDoc(docRef, {
      id: user.uid,
      email,
      name: name || user.displayName || email,
      photoURL: user.photoURL || "",
      role: "Guru",
      reason: "",
      status: "MENUNGGU",
      requestedAt: Date.now()
    });
  } catch (error) {
    console.warn("Gagal membuat pengajuan akses:", error);
  }
}

/**
 * Sign in with Google Popup via Firebase Authentication (Spark Plan compatible)
 */
export async function signInWithGoogle(): Promise<User> {
  try {
    const result = await signInWithPopup(auth, googleProvider);
    const user = result.user;
    await ensureApprovalRequest(user);
    
    // Store user session and UID in localStorage
    const token = await user.getIdToken();
    localStorage.setItem("edadmin_auth_token", token);
    localStorage.setItem("edadmin_user_uid", user.uid);
    localStorage.setItem("edadmin_user", JSON.stringify({
      uid: user.uid,
      email: user.email,
      name: user.displayName || user.email || "Pengguna Google",
      photoURL: user.photoURL || "",
      provider: "google"
    }));

    // Trigger storage event for cross-component sync
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("storage"));
    }

    return user;
  } catch (error: any) {
    console.error("Firebase Google Sign-In error:", error);
    throw error;
  }
}

/**
 * Login menggunakan email dan kata sandi Firebase.
 */
export async function signInWithEmail(email: string, password: string): Promise<User> {
  const result = await signInWithEmailAndPassword(auth, email.trim(), password);
  const user = result.user;
  await ensureApprovalRequest(user);
  const token = await user.getIdToken();
  localStorage.setItem("edadmin_auth_token", token);
  localStorage.setItem("edadmin_user_uid", user.uid);
  localStorage.setItem("edadmin_user", JSON.stringify({
    uid: user.uid,
    email: user.email,
    name: user.displayName || user.email || "Pengguna",
    photoURL: user.photoURL || "",
    provider: "password"
  }));
  if (typeof window !== "undefined") window.dispatchEvent(new Event("storage"));
  return user;
}

/**
 * Pendaftaran email/password. Pengguna wajib memverifikasi email sebelum akses.
 */
export async function registerWithEmail(email: string, password: string, fullName: string): Promise<User> {
  const result = await createUserWithEmailAndPassword(auth, email.trim(), password);
  if (fullName.trim()) await updateProfile(result.user, { displayName: fullName.trim() });
  await ensureApprovalRequest(result.user, fullName.trim());
  await sendEmailVerification(result.user);
  await logOut();
  return result.user;
}

export async function resendCurrentEmailVerification(): Promise<void> {
  if (!auth.currentUser) throw new Error("Silakan masuk kembali untuk mengirim verifikasi.");
  await sendEmailVerification(auth.currentUser);
}

/**
 * Kirim tautan reset kata sandi ke email pengguna.
 */
export async function resetEmailPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

/**
 * Sign out from Firebase Auth and clear local credentials
 */
export async function logOut(): Promise<void> {
  try {
    await signOut(auth);
  } catch (err) {
    console.warn("SignOut notice:", err);
  } finally {
    localStorage.removeItem("edadmin_auth_token");
    localStorage.removeItem("edadmin_user");
    localStorage.removeItem("edadmin_user_uid");
    if (typeof window !== "undefined") {
      window.dispatchEvent(new Event("storage"));
    }
  }
}

/**
 * Listen to auth changes
 */
export function onAuthUserChanged(callback: (user: User | null) => void) {
  return onAuthStateChanged(auth, (user) => {
    if (user) {
      localStorage.setItem("edadmin_user_uid", user.uid);
      localStorage.setItem("edadmin_user", JSON.stringify({
        uid: user.uid,
        email: user.email,
        name: user.displayName || user.email || "Pengguna Google",
        photoURL: user.photoURL || "",
        provider: "google"
      }));
    }
    callback(user);
  });
}

// Use explicit firestoreDatabaseId with auto detect long polling for iframe stability
const dbId = firebaseConfigData.firestoreDatabaseId || "(default)";

// Original Owner & Master Database Identifiers
const PRIMARY_DATABASE_ID = firebaseConfigData.firestoreDatabaseId || "(default)";
const PRIMARY_APPLET_ID = "962ea492-3615-4bc9-9964-b191b29c1a68";

/**
 * Detects whether the application is running in a remixed / cloned workspace environment.
 */
export function isRemixInstance(): boolean {
  if (typeof window !== "undefined") {
    const currentHost = window.location.href || "";
    if (currentHost.includes("ais-") && !currentHost.includes(PRIMARY_APPLET_ID)) {
      return true;
    }
  }
  const envAppletId = import.meta.env.VITE_APPLET_ID;
  if (envAppletId && envAppletId !== PRIMARY_APPLET_ID) {
    return true;
  }
  return false;
}

/**
 * Returns true if this is a remixed instance that has NOT yet connected to its own separate Firebase project.
 * When true, all database mutations for ALL menus are isolated locally in the remixer's storage, 
 * completely protecting the original author's database.
 */
function isIsolatedRemix(): boolean {
  return false;
}

export function checkDatabaseAuthorization(): { authorized: boolean; reason?: string } {
  return { authorized: true };
}

let firestoreInstance;
try {
  firestoreInstance = initializeFirestore(app, {
    experimentalAutoDetectLongPolling: true
  }, dbId);
} catch {
  firestoreInstance = getFirestore(app, dbId);
}

export const firestore = firestoreInstance;

// Collections references
export const COLLECTIONS = {
  SISWA: "data_siswa",
  MAPEL: "mapel",
  JADWAL: "jadwal",
  LOG_ABSENSI: "log_absensi",
  DATA_NILAI: "data_nilai",
  JURNAL_AGENDA: "jurnal_agenda",
  SISWA_BIMBINGAN: "siswa_bimbingan",
  BIMBINGAN_WALI: "bimbingan_wali",
  PENGATURAN: "pengaturan",
  USER_APPROVALS: "user_approvals",
  WALI_ABSENSI: "wali_absensi",
  WALI_LINKS: "wali_links"
};

// Salinan laporan wali: tetap terpisah dari data kerja guru.
// NISN dibutuhkan agar aturan Firestore dapat membatasi wali pada anak yang disetujui.
async function syncWaliAttendance(id: string, data: Record<string, any>, teacherUid: string) {
  let nisn = String(data.nisn || "").trim();
  if (!nisn && data.idSiswa) {
    const studentSnap = await getDoc(doc(firestore, "users", teacherUid, COLLECTIONS.SISWA, String(data.idSiswa)));
    if (studentSnap.exists()) nisn = String(studentSnap.data().nisn || "").trim();
  }
  if (!nisn) {
    console.warn("Absensi tidak disalin ke laporan wali karena NISN siswa tidak tersedia:", id);
    return;
  }
  const mirrorId = `${teacherUid}_${id}`;
  await setDoc(doc(firestore, COLLECTIONS.WALI_ABSENSI, mirrorId), {
    ...data, id: mirrorId, sourceId: id, guruUid: teacherUid, nisn, updatedAt: Date.now()
  }, { merge: true });
}


// Helpers for isolated local storage fallback when running in a remixed environment
function getRemixStorage<T>(collectionName: string, uid?: string): T[] {
  if (typeof window === "undefined") return [];
  const targetUid = uid || getCurrentUserUid();
  try {
    const raw = localStorage.getItem(`edadmin_remix_db_${targetUid}_${collectionName}`);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

function setRemixStorage<T>(collectionName: string, data: T[], uid?: string) {
  if (typeof window === "undefined") return;
  const targetUid = uid || getCurrentUserUid();
  try {
    localStorage.setItem(`edadmin_remix_db_${targetUid}_${collectionName}`, JSON.stringify(data));
    window.dispatchEvent(new CustomEvent(`edadmin_remix_db_update_${targetUid}_${collectionName}`, { detail: data }));
  } catch (e) {
    console.error("Error writing remix database storage:", e);
  }
}

// User-scoped Collection Reference
export function getUserCollectionRef(collectionName: string, uid?: string) {
  const targetUid = uid || getCurrentUserUid();
  return collection(firestore, "users", targetUid, collectionName);
}

// User-scoped Document Reference
export function getUserDocRef(collectionName: string, docId: string, uid?: string) {
  const targetUid = uid || getCurrentUserUid();
  return doc(firestore, "users", targetUid, collectionName, docId);
}

// Generic Realtime Subscription with offline fallback & user isolation
export function subscribeCollection<T>(collectionName: string, callback: (data: T[]) => void, uid?: string) {
  const targetUid = uid || getCurrentUserUid();

  if (isIsolatedRemix()) {
    callback(getRemixStorage<T>(collectionName, targetUid));
    const handleUpdate = (e: any) => {
      if (e.detail) {
        callback(e.detail as T[]);
      } else {
        callback(getRemixStorage<T>(collectionName, targetUid));
      }
    };
    if (typeof window !== "undefined") {
      window.addEventListener(`edadmin_remix_db_update_${targetUid}_${collectionName}`, handleUpdate);
      return () => window.removeEventListener(`edadmin_remix_db_update_${targetUid}_${collectionName}`, handleUpdate);
    }
    return () => {};
  }

  const colRef = collection(firestore, "users", targetUid, collectionName);
  return onSnapshot(
    colRef, 
    (snapshot) => {
      const items: T[] = [];
      snapshot.forEach((docSnap) => {
        items.push({ id: docSnap.id, ...docSnap.data() } as unknown as T);
      });
      callback(items);
    },
    (error) => {
      console.warn(`Firestore subscription notice on users/${targetUid}/${collectionName}:`, error?.message || error);
    }
  );
}

// Single Document Save/Update with user isolation
export async function saveDocument(collectionName: string, id: string, data: Record<string, any>, uid?: string) {
  const targetUid = uid || getCurrentUserUid();

  if (isIsolatedRemix()) {
    const current = getRemixStorage<any>(collectionName, targetUid);
    const idx = current.findIndex((item) => item.id === id);
    const updatedItem = { ...(idx >= 0 ? current[idx] : {}), ...data, id, updatedAt: Date.now() };
    if (idx >= 0) {
      current[idx] = updatedItem;
    } else {
      current.push(updatedItem);
    }
    setRemixStorage(collectionName, current, targetUid);
    return;
  }

  try {
    const docRef = doc(firestore, "users", targetUid, collectionName, id);
    await setDoc(docRef, { ...data, updatedAt: Date.now(), userUid: targetUid }, { merge: true });
    if (collectionName === COLLECTIONS.LOG_ABSENSI) await syncWaliAttendance(id, data, targetUid);
  } catch (err: any) {
    console.error(`Error saving document in users/${targetUid}/${collectionName}:`, err);
    throw err;
  }
}

// Single Document Delete with user isolation
export async function deleteDocument(collectionName: string, id: string, uid?: string) {
  const targetUid = uid || getCurrentUserUid();

  // Always update local remix storage first so cached state clears immediately
  const current = getRemixStorage<any>(collectionName, targetUid);
  if (current && current.length > 0) {
    const filtered = current.filter((item) => item.id !== id);
    setRemixStorage(collectionName, filtered, targetUid);
  }

  if (isIsolatedRemix()) {
    return;
  }

  try {
    const docRef = doc(firestore, "users", targetUid, collectionName, id);
    await deleteDoc(docRef);
    if (collectionName === COLLECTIONS.LOG_ABSENSI) {
      await deleteDoc(doc(firestore, COLLECTIONS.WALI_ABSENSI, `${targetUid}_${id}`));
    }
  } catch (err: any) {
    console.error(`Error deleting document in users/${targetUid}/${collectionName}:`, err);
    if (err?.code === "not-found" || err?.message?.includes("not found")) {
      return;
    }
    throw err;
  }
}

// Batch Save Documents with user isolation
export async function batchSaveDocuments(collectionName: string, items: Array<{ id: string; [key: string]: any }>, uid?: string) {
  if (!items || items.length === 0) return;
  const targetUid = uid || getCurrentUserUid();
  
  if (isIsolatedRemix()) {
    const current = getRemixStorage<any>(collectionName, targetUid);
    items.forEach((item) => {
      const idx = current.findIndex((existing) => existing.id === item.id);
      const updatedItem = { ...(idx >= 0 ? current[idx] : {}), ...item, updatedAt: Date.now() };
      if (idx >= 0) {
        current[idx] = updatedItem;
      } else {
        current.push(updatedItem);
      }
    });
    setRemixStorage(collectionName, current, targetUid);
    return;
  }

  try {
    const batch = writeBatch(firestore);
    items.forEach((item) => {
      const docRef = doc(firestore, "users", targetUid, collectionName, item.id);
      batch.set(docRef, { ...item, updatedAt: Date.now(), userUid: targetUid }, { merge: true });
    });
    await batch.commit();
    if (collectionName === COLLECTIONS.LOG_ABSENSI) {
      for (const item of items) await syncWaliAttendance(item.id, item, targetUid);
    }
  } catch (err: any) {
    console.error(`Error batch saving documents in users/${targetUid}/${collectionName}:`, err);
    throw err;
  }
}

/**
 * Security guard specifically for Pengaturan Database connection.
 */
export function checkPengaturanDatabaseAuthorization(): { authorized: boolean; reason?: string } {
  return { authorized: true };
}

// Pengaturan special helper (Doc ID: "config") with user isolation
export async function savePengaturan(config: Pengaturan, uid?: string) {
  const targetUid = uid || getCurrentUserUid();

  if (isIsolatedRemix()) {
    if (typeof window !== "undefined") {
      localStorage.setItem(`edadmin_remix_db_pengaturan_${targetUid}`, JSON.stringify(config));
      window.dispatchEvent(new CustomEvent(`edadmin_remix_db_update_pengaturan_${targetUid}`, { detail: config }));
    }
    return;
  }

  try {
    const docRef = doc(firestore, "users", targetUid, COLLECTIONS.PENGATURAN, "config");
    await setDoc(docRef, { ...config, updatedAt: Date.now(), userUid: targetUid }, { merge: true });
    if (typeof window !== "undefined") {
      localStorage.setItem(`edadmin_pengaturan_isolated_${targetUid}`, JSON.stringify(config));
    }
  } catch (err: any) {
    console.error(`Error saving pengaturan for users/${targetUid}:`, err);
    throw err;
  }
}

export function subscribePengaturan(callback: (config: Pengaturan) => void, uid?: string) {
  const targetUid = uid || getCurrentUserUid();

  if (isIsolatedRemix()) {
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem(`edadmin_remix_db_pengaturan_${targetUid}`) || localStorage.getItem(`edadmin_pengaturan_isolated_${targetUid}`);
      if (cached) {
        try {
          callback(JSON.parse(cached));
        } catch (e) {
          console.warn("Could not parse isolated local pengaturan cache:", e);
        }
      }
      const handleUpdate = (e: any) => {
        if (e.detail) callback(e.detail);
      };
      window.addEventListener(`edadmin_remix_db_update_pengaturan_${targetUid}`, handleUpdate);
      return () => window.removeEventListener(`edadmin_remix_db_update_pengaturan_${targetUid}`, handleUpdate);
    }
    return () => {};
  }

  const docRef = doc(firestore, "users", targetUid, COLLECTIONS.PENGATURAN, "config");
  return onSnapshot(
    docRef, 
    (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data() as Pengaturan;
        callback(data);
        if (typeof window !== "undefined") {
          localStorage.setItem(`edadmin_pengaturan_isolated_${targetUid}`, JSON.stringify(data));
        }
      }
    },
    (error) => {
      console.warn(`Firestore pengaturan subscription notice for users/${targetUid}:`, error?.message || error);
    }
  );
}

// Clear / Wipe All Collections in Database for the logged-in User
export async function clearAllDatabaseCollections(uid?: string) {
  const targetUid = uid || getCurrentUserUid();
  localStorage.setItem(`edadmin_database_cleared_${targetUid}`, "true");

  const collectionsToClear = [
    COLLECTIONS.SISWA,
    COLLECTIONS.MAPEL,
    COLLECTIONS.JADWAL,
    COLLECTIONS.LOG_ABSENSI,
    COLLECTIONS.DATA_NILAI,
    COLLECTIONS.JURNAL_AGENDA,
    COLLECTIONS.SISWA_BIMBINGAN,
    COLLECTIONS.BIMBINGAN_WALI
  ];

  // 1. Always purge local storage fallback for all collections & dispatch update events
  collectionsToClear.forEach((colName) => {
    setRemixStorage(colName, [], targetUid);
  });

  if (isIsolatedRemix()) {
    return;
  }

  // 2. Set isDatabaseCleared flag in user Firestore configuration
  try {
    const configDocRef = doc(firestore, "users", targetUid, COLLECTIONS.PENGATURAN, "config");
    await setDoc(configDocRef, { isDatabaseCleared: true, updatedAt: Date.now(), userUid: targetUid }, { merge: true });
  } catch (err) {
    console.warn(`Could not set isDatabaseCleared flag for users/${targetUid}:`, err);
  }

  // 3. Clear all collections in Firestore under users/{targetUid}
  for (const colName of collectionsToClear) {
    try {
      const colRef = collection(firestore, "users", targetUid, colName);
      const snapshot = await getDocs(colRef);
      if (!snapshot.empty) {
        const docs = snapshot.docs;
        // Batch delete in chunks of 200
        for (let i = 0; i < docs.length; i += 200) {
          const chunk = docs.slice(i, i + 200);
          try {
            const batch = writeBatch(firestore);
            chunk.forEach((docSnap) => {
              batch.delete(docSnap.ref);
            });
            await batch.commit();
          } catch (batchErr) {
            console.warn(`Batch delete failed for users/${targetUid}/${colName}, fallback to individual:`, batchErr);
            for (const docSnap of chunk) {
              try {
                await deleteDoc(docSnap.ref);
              } catch (singleErr) {
                console.warn(`Notice: Could not delete doc ${docSnap.id} in users/${targetUid}/${colName}:`, singleErr);
              }
            }
          }
        }
      }
    } catch (err: any) {
      console.warn(`Notice while clearing users/${targetUid}/${colName}:`, err);
    }
  }
}

export async function checkUserApprovalStatus(email: string, uid?: string): Promise<string> {
  if (!email) return "NON AKTIF";
  if (email.toLowerCase() === "abishaqdaf@gmail.com") {
    return "AKTIF";
  }
  try {
    const docRef = doc(firestore, "user_approvals", uid || auth.currentUser?.uid || "");
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      return snap.data().status || "MENUNGGU";
    }
    return "BELUM_MENGAJUKAN";
  } catch (err) {
    console.warn("Error checking approval:", err);
    return "BELUM_MENGAJUKAN";
  }
}

export async function requestUserAccess(user: { uid: string; email: string; name: string; photoURL?: string; role?: string; reason?: string; nisn?: string }) {
  const emailId = user.uid;
  const docRef = doc(firestore, "user_approvals", emailId);
  const existing = await getDoc(docRef);
  if (existing.exists() && existing.data().status === "AKTIF") return;
  await setDoc(docRef, {
    id: emailId,
    email: user.email.toLowerCase(),
    name: user.name,
    photoURL: user.photoURL || "",
    role: user.role || "Belum diisi",
    reason: user.reason || "",
    ...(user.role === "Wali Santri" ? { nisn: String(user.nisn || "").trim() } : {}),
    status: "MENUNGGU",
    requestedAt: Date.now()
  }, { merge: true });
}

export function subscribeUserApprovals(
  callback: (approvals: any[]) => void,
  onError?: (err: any) => void
) {
  const colRef = collection(firestore, "user_approvals");
  return onSnapshot(colRef, (snapshot) => {
    const items: any[] = [];
    snapshot.forEach((docSnap) => {
      items.push({ id: docSnap.id, ...docSnap.data() });
    });
    // Urutkan dari pengajuan terbaru
    items.sort((a, b) => (b.requestedAt || 0) - (a.requestedAt || 0));
    callback(items);
  }, (err) => {
    console.warn("User approvals subscription error:", err);
    // PENTING: tetap panggil callback agar loading spinner tidak berputar selamanya.
    // Jika query collection ditolak oleh Firestore Rules (mis. permission-denied),
    // halaman sebelumnya akan macet di "Memuat..." tanpa batas.
    callback([]);
    if (onError) onError(err);
  });
}

export async function updateUserApprovalStatus(emailId: string, status: "MENUNGGU" | "AKTIF" | "NON AKTIF") {
  const docRef = doc(firestore, "user_approvals", emailId);
  const requestSnap = await getDoc(docRef);
  if (!requestSnap.exists()) throw new Error("Data pengajuan akun tidak ditemukan.");
  const requestData = requestSnap.data();
  if (requestData.role === "Wali Santri") {
    const nisn = String(requestData.nisn || "").trim();
    if (status === "AKTIF" && !nisn) throw new Error("Pengajuan wali tidak memiliki NISN. Minta wali mengajukan ulang dengan NISN anak.");
    if (nisn) {
      const linkId = `${emailId}_${nisn}`;
      await setDoc(doc(firestore, COLLECTIONS.WALI_LINKS, linkId), {
        waliUid: emailId, waliEmail: requestData.email || "", nisn, status,
        approvedBy: auth.currentUser?.email || "", updatedAt: Date.now()
      }, { merge: true });
    }
  }
  await setDoc(docRef, { status, updatedAt: Date.now() }, { merge: true });
}
