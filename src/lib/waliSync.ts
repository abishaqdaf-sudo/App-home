// Menyalin absensi guru (users/{uid}/log_absensi) ke koleksi wali_absensi
// yang dibaca Portal Wali. Berjalan dari browser, tanpa Cloud Functions.
import { collection, doc, getDoc, getDocsFromServer, onSnapshot, query, setDoc, where, writeBatch } from "firebase/firestore";
import { firestore, isAdminUser } from "./firebase";

export const normNisn = (v: unknown) => {
  const s = String(v ?? "").replace(/\s/g, "");
  return /^\d{1,9}$/.test(s) ? s.padStart(10, "0") : s;
};

type Row = { id: string; [k: string]: any };
const FIELDS = ["teacherUid", "sourceAttendanceId", "nisn", "idSiswa", "namaSiswa", "kelas", "tanggal", "status", "mapel", "namaGuru"];
const rows = (snap: any): Row[] => snap.docs.map((d: any) => ({ ...d.data(), id: d.id }));
const mirrorQuery = (uid: string) => query(collection(firestore, "wali_absensi"), where("teacherUid", "==", uid));

export type SyncResult = { total: number; tanpaNisn: string[] };

// Indeks NISN + nama, dipakai Rules untuk memverifikasi wali.
const indexed = new Map<string, string>();
async function indexSiswa(uid: string, students: Row[]) {
  const todo = new Map<string, string>();
  for (const s of students) {
    const nisn = normNisn(s.nisn);
    const namaLower = String(s.nama || "").trim().toLowerCase();
    if (/^\d{10}$/.test(nisn) && namaLower && indexed.get(nisn) !== namaLower) todo.set(nisn, namaLower);
  }
  const list = [...todo];
  for (let i = 0; i < list.length; i += 400) {
    const part = list.slice(i, i + 400);
    const batch = writeBatch(firestore);
    part.forEach(([nisn, namaLower]) =>
      batch.set(doc(firestore, "siswa_index", nisn), { nisn, namaLower, teacherUid: uid, updatedAt: Date.now() }));
    await batch.commit();
    part.forEach(([nisn, namaLower]) => indexed.set(nisn, namaLower));
  }
}

async function reconcile(uid: string, logs: Row[], students: Row[], mirrors: Row[]): Promise<SyncResult> {
  // Indeks wali hanya ditulis admin, pemilik data murid.
  if (isAdminUser()) await indexSiswa(uid, students);
  const byId = new Map(students.map((s) => [String(s.id), s]));
  const byNisn = new Map(students.map((s) => [String(s.nisn), s]));
  const old = new Map(mirrors.map((m) => [m.id, m]));
  const keep = new Set<string>();
  const missing = new Set<string>();
  const writes: Array<[string, Record<string, string> | null]> = [];

  for (const log of logs) {
    const id = `${uid}_${log.id}`;
    const student = byId.get(String(log.idSiswa)) || byNisn.get(String(log.idSiswa));
    const prev = old.get(id);
    // Siswa yang sudah dihapus dari master tetap mempertahankan riwayatnya.
    const nisn = student ? normNisn(student.nisn) : prev?.nisn || "";
    if (!nisn) { missing.add(String(log.namaSiswa || student?.nama || log.idSiswa)); continue; }
    keep.add(id);
    const data: Record<string, string> = {
      teacherUid: uid,
      sourceAttendanceId: log.id,
      nisn,
      idSiswa: String(log.idSiswa || ""),
      namaSiswa: String(log.namaSiswa || student?.nama || ""),
      kelas: String(log.kelas || student?.kelas || ""),
      tanggal: String(log.tanggal || log.waktu || ""),
      status: String(log.status || ""),
      mapel: String(log.mapel || ""),
      namaGuru: String(log.namaGuru || ""),
    };
    if (!prev || FIELDS.some((f) => prev[f] !== data[f])) writes.push([id, data]);
  }
  mirrors.forEach((m) => { if (!keep.has(m.id)) writes.push([m.id, null]); });

  for (let i = 0; i < writes.length; i += 400) {
    const batch = writeBatch(firestore);
    writes.slice(i, i + 400).forEach(([id, data]) => {
      const ref = doc(firestore, "wali_absensi", id);
      if (data) batch.set(ref, { ...data, updatedAt: Date.now() });
      else batch.delete(ref);
    });
    await batch.commit();
  }
  return { total: keep.size, tanpaNisn: [...missing] };
}

/** Sinkron otomatis selama guru membuka aplikasi. Mengembalikan fungsi berhenti. */
export function startWaliSync(uid: string, onStatus: (message: string) => void) {
  const state: { logs?: Row[]; students?: Row[]; mirrors?: Row[] } = {};
  let timer: ReturnType<typeof setTimeout> | undefined;
  let running = false, again = false, stopped = false;
  const fail = (e: any) => onStatus(`Absensi belum terkirim ke Portal Wali (${e?.code || e?.message}). Periksa Firestore Rules.`);

  const run = async () => {
    if (stopped || !state.logs || !state.students || !state.mirrors) return;
    if (running) { again = true; return; }
    running = true;
    try {
      const r = await reconcile(uid, state.logs, state.students, state.mirrors);
      onStatus(r.tanpaNisn.length ? `NISN kosong, absensi belum terkirim ke wali: ${r.tanpaNisn.slice(0, 5).join(", ")}${r.tanpaNisn.length > 5 ? " dan lainnya" : ""}.` : "");
    } catch (e) { fail(e); }
    running = false;
    if (again) { again = false; run(); }
  };

  const listen = (key: "logs" | "students" | "mirrors", source: any) =>
    onSnapshot(source, { includeMetadataChanges: true }, (snap: any) => {
      // Tunggu data dari server agar cache kosong tidak dianggap "semua terhapus".
      if (snap.metadata.fromCache) return;
      state[key] = rows(snap);
      clearTimeout(timer);
      timer = setTimeout(run, 800);
    }, fail);

  const unsubs = [
    listen("logs", collection(firestore, "users", uid, "log_absensi")),
    listen("students", collection(firestore, "data_siswa")),
    listen("mirrors", mirrorQuery(uid)),
  ];
  return () => { stopped = true; clearTimeout(timer); unsubs.forEach((u) => u()); };
}

export const nisnFromReason = (reason: unknown) => normNisn(String(reason || "").match(/NISN=([^|]+)/)?.[1] || "");

/** Admin: kirim seluruh riwayat semua guru dan lengkapi tautan wali yang sudah aktif. */
export async function syncSemua(adminUid: string, approvals: Row[]) {
  const teachers = new Set([adminUid, ...approvals.filter((a) => a.role !== "WALI" && a.status === "AKTIF").map((a) => a.id)]);
  let total = 0;
  const missing: string[] = [];
  const students = await getDocsFromServer(collection(firestore, "data_siswa"));
  for (const uid of teachers) {
    const [logs, mirrors] = await Promise.all([
      getDocsFromServer(collection(firestore, "users", uid, "log_absensi")),
      getDocsFromServer(mirrorQuery(uid)),
    ]);
    const r = await reconcile(uid, rows(logs), rows(students), rows(mirrors));
    total += r.total;
    missing.push(...r.tanpaNisn);
  }
  for (const a of approvals.filter((x) => x.role === "WALI" && x.status === "AKTIF")) {
    const ref = doc(firestore, "wali_links", a.id);
    const snap = await getDoc(ref);
    const current: string[] = snap.exists() ? (snap.data().nisnList || []).map(String) : [];
    const next = current.length ? current.map(normNisn) : [nisnFromReason(a.reason)].filter(Boolean);
    if (next.join() !== current.join()) await setDoc(ref, { nisnList: next, updatedAt: Date.now() }, { merge: true });
  }
  return { total, tanpaNisn: [...new Set(missing)] };
}
