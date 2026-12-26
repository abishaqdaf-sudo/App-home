import { initializeApp, getApps, getApp } from "firebase/app";
import { 
  getAuth, 
  GoogleAuthProvider, 
  signInWithPopup, 
  signOut, 
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  sendEmailVerification,
  User 
} from "firebase/auth";
import { 
  getFirestore,
  collection, 
  doc, 
  setDoc, 
  deleteDoc, 
  onSnapshot, 
  getDocs,
  writeBatch,
  getDoc,
  updateDoc,
  serverTimestamp
} from "firebase/firestore";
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

// Firebase project PKBM Darul Hikam (project baru)
const firebaseConfig = {
  apiKey: "AIzaSyCfxev_he7MZlZIcOntrjbyrxorw7URgVU",
  authDomain: "adminpkbm-54583.firebaseapp.com",
  projectId: "adminpkbm-54583",
  storageBucket: "adminpkbm-54583.firebasestorage.app",
  messagingSenderId: "221346832682",
  appId: "1:221346832682:web:08c7177296853550f2be53",
  measurementId: "G-MYX2PBP9DQ"
};

export const ADMIN_EMAIL = "abishaqdaf@gmail.com";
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
 * Hak akses menggunakan skema Firestore Darul Hikam:
 * darul_hikam_access_requests/{uid}
 * field: uid, email, nama, jabatan, status (menunggu/disetujui/ditolak)
 */
export type AccessProfile = {
  uid: string;
  email: string;
  name: string;
  role: string;
  status: "pending" | "approved" | "rejected" | "disabled";
};

function isMainAdminUser(user: User | null): boolean {
  return !!user && (user.email || "").trim().toLowerCase() === ADMIN_EMAIL;
}

function mapAccessRequest(uid: string, data: Record<string, any>): AccessProfile {
  const rawStatus = String(data.status || "").toLowerCase();
  const status: AccessProfile["status"] =
    rawStatus === "disetujui" || rawStatus === "approved" ? "approved" :
    rawStatus === "ditolak" || rawStatus === "rejected" ? "rejected" :
    rawStatus === "dinonaktifkan" || rawStatus === "disabled" ? "disabled" : "pending";
  return {
    uid,
    email: String(data.email || ""),
    name: String(data.nama || data.name || ""),
    role: String(data.jabatan || data.requestedRole || "Guru"),
    status
  };
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  await createAccessRequest(result.user);
  return result.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const user = (await signInWithEmailAndPassword(auth, email.trim(), password)).user;
  await createAccessRequest(user);
  return user;
}

export async function registerWithEmail(email: string, password: string, name: string, requestedRole: string): Promise<User> {
  const user = (await createUserWithEmailAndPassword(auth, email.trim(), password)).user;
  await sendEmailVerification(user);
  if (!isMainAdminUser(user)) {
    await createAccessRequest(user, name, requestedRole);
  }
  return user;
}

export async function resetUserPassword(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export async function createAccessRequest(user: User, name?: string, requestedRole = "Guru"): Promise<void> {
  const email = (user.email || "").trim().toLowerCase();
  if (!email) throw new Error("Akun Firebase tidak memiliki alamat email.");

  if (isMainAdminUser(user)) {
    if (!user.emailVerified) {
      throw new Error("Email Admin Utama belum diverifikasi. Buka email verifikasi Firebase, lalu masuk kembali.");
    }
    return;
  }

  const requestRef = doc(firestore, "darul_hikam_access_requests", user.uid);
  const displayName = (name || user.displayName || email.split("@")[0] || "Anggota").trim();
  const requestData = {
    uid: user.uid,
    email,
    nama: displayName.slice(0, 100),
    jabatan: (requestedRole || "Guru").trim().slice(0, 100),
    status: "menunggu",
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp()
  };

  // Rules Darul Hikam mengizinkan CREATE untuk dokumen milik sendiri.
  // Jangan getDoc lebih dahulu: pada dokumen yang belum ada, rule read berbasis
  // resource.data.uid dapat menolak pembacaan sebelum permintaan sempat dibuat.
  try {
    await setDoc(requestRef, requestData);
  } catch (createError: any) {
    // Jika permintaan sudah pernah dibuat, create akan ditolak sebagai update.
    // Pastikan dokumen memang sudah ada dan milik akun ini; jika tidak, teruskan error.
    const existing = await getDoc(requestRef);
    if (!existing.exists() || existing.data().uid !== user.uid) {
      throw createError;
    }
  }
}

export async function getAccessProfile(user: User): Promise<AccessProfile | null> {
  await user.getIdToken(true);
  if (isMainAdminUser(user)) {
    if (!user.emailVerified) {
      throw new Error("Email Admin Utama belum diverifikasi. Buka email verifikasi Firebase, lalu masuk kembali.");
    }
    return { uid: user.uid, email: user.email || ADMIN_EMAIL, name: user.displayName || "Admin Utama", role: "Admin Utama", status: "approved" };
  }

  await createAccessRequest(user);
  const requestSnap = await getDoc(doc(firestore, "darul_hikam_access_requests", user.uid));
  return requestSnap.exists() ? mapAccessRequest(user.uid, requestSnap.data()) : null;
}

export async function approveAccessRequest(uid: string, email: string, name: string, role: string): Promise<void> {
  const admin = auth.currentUser;
  if (!isMainAdminUser(admin) || !admin?.emailVerified) {
    throw new Error("Hanya Admin Utama terverifikasi yang boleh menyetujui akses.");
  }
  await admin.getIdToken(true);
  await updateDoc(doc(firestore, "darul_hikam_access_requests", uid), {
    status: "disetujui",
    email: email.trim().toLowerCase(),
    nama: name,
    jabatan: role,
    approvedBy: ADMIN_EMAIL,
    updatedAt: serverTimestamp()
  });
}

export async function rejectAccessRequest(uid: string): Promise<void> {
  const admin = auth.currentUser;
  if (!isMainAdminUser(admin) || !admin?.emailVerified) {
    throw new Error("Hanya Admin Utama terverifikasi yang boleh menolak akses.");
  }
  await admin.getIdToken(true);
  await updateDoc(doc(firestore, "darul_hikam_access_requests", uid), {
    status: "ditolak",
    rejectedBy: ADMIN_EMAIL,
    updatedAt: serverTimestamp()
  });
}

export function subscribeAccessProfile(
  user: User,
  onProfile: (p: AccessProfile | null) => void,
  onError?: (msg: string) => void
): () => void {
  let unsubscribe: (() => void) | undefined;
  let cancelled = false;

  (async () => {
    try {
      await user.getIdToken(true);
      if (isMainAdminUser(user)) {
        if (!user.emailVerified) throw new Error("Email Admin Utama belum diverifikasi.");
        if (!cancelled) {
          onProfile({ uid: user.uid, email: user.email || ADMIN_EMAIL, name: user.displayName || "Admin Utama", role: "Admin Utama", status: "approved" });
        }
        return;
      }

      if (cancelled) return;
      unsubscribe = onSnapshot(
        doc(firestore, "darul_hikam_access_requests", user.uid),
        (snap) => onProfile(snap.exists() ? mapAccessRequest(user.uid, snap.data()) : null),
        (error) => onError?.(error?.message || "Gagal membaca status permintaan hak akses.")
      );
    } catch (e: any) {
      if (!cancelled) onError?.(e?.message || "Gagal memeriksa hak akses.");
    }
  })();

  return () => {
    cancelled = true;
    unsubscribe?.();
  };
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

// Gunakan database Firestore (default) pada proyek Firebase baru.
export const firestore = getFirestore(app);

/**
 * Detects whether the application is running in a remixed / cloned workspace environment.
 */
export function isRemixInstance(): boolean {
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
  PENGATURAN: "pengaturan"
};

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
