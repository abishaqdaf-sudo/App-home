import React, { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import {
  firestore,
  auth,
  ADMIN_EMAIL,
  approveAccessRequest,
  rejectAccessRequest
} from "../lib/firebase";
import { Check, X, Users } from "lucide-react";

type RequestItem = {
  uid: string;
  email: string;
  name: string;
  requestedRole: string;
  status: "menunggu" | "disetujui" | "ditolak" | string;
};

export const AdminAccessPanel: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<RequestItem[]>([]);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    let unsubscribe: (() => void) | undefined;

    const start = async () => {
      try {
        const user = auth.currentUser;
        if (!user) throw new Error("Sesi Admin belum aktif. Silakan masuk kembali.");
        if ((user.email || "").trim().toLowerCase() !== ADMIN_EMAIL || !user.emailVerified) {
          throw new Error("Panel ini hanya untuk Admin Utama dengan email terverifikasi.");
        }
        await user.getIdToken(true);
        if (cancelled) return;

        unsubscribe = onSnapshot(
          collection(firestore, "darul_hikam_access_requests"),
          (snap) => {
            if (cancelled) return;
            const rows = snap.docs.map((d) => {
              const data = d.data();
              return {
                uid: d.id,
                email: String(data.email || ""),
                name: String(data.nama || ""),
                requestedRole: String(data.jabatan || "Guru"),
                status: String(data.status || "menunggu")
              };
            });
            rows.sort((a, b) => a.name.localeCompare(b.name, "id"));
            setItems(rows);
            setMessage("");
            setLoading(false);
          },
          (e) => {
            setMessage("Gagal memuat permintaan anggota: " + e.message);
            setLoading(false);
          }
        );
      } catch (e: any) {
        if (!cancelled) {
          setMessage(e?.message || "Gagal menyiapkan Panel Admin.");
          setLoading(false);
        }
      }
    };

    start();
    return () => {
      cancelled = true;
      unsubscribe?.();
    };
  }, []);

  const pending = items.filter((x) => x.status === "menunggu");
  const approved = items.filter((x) => x.status === "disetujui");
  const rejected = items.filter((x) => x.status === "ditolak");

  const approve = async (r: RequestItem) => {
    const role = window.prompt("Tetapkan jabatan anggota:", r.requestedRole || "Guru");
    if (!role?.trim()) return;
    setBusy(r.uid);
    setMessage("");
    try {
      await approveAccessRequest(r.uid, r.email, r.name, role.trim());
      setMessage(`Permintaan ${r.email} disetujui. Anggota dapat masuk ke dashboard.`);
    } catch (e: any) {
      setMessage(e?.message || "Gagal menyetujui permintaan.");
    } finally {
      setBusy("");
    }
  };

  const reject = async (r: RequestItem) => {
    if (!window.confirm(`Tolak permintaan akses dari ${r.email}?`)) return;
    setBusy(r.uid);
    setMessage("");
    try {
      await rejectAccessRequest(r.uid);
      setMessage(`Permintaan ${r.email} ditolak.`);
    } catch (e: any) {
      setMessage(e?.message || "Gagal menolak permintaan.");
    } finally {
      setBusy("");
    }
  };

  const renderRows = (rows: RequestItem[], actions = false) => rows.length === 0
    ? <p className="text-sm text-slate-500 py-4 text-center">Belum ada data.</p>
    : rows.map((r) => (
      <div key={r.uid} className="border dark:border-slate-700 rounded-xl p-3 mb-3 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
        <div className="min-w-0">
          <b className="block text-sm dark:text-white">{r.name || "Nama belum diisi"}</b>
          <span className="block text-xs text-slate-500 break-all">{r.email}</span>
          <span className="text-xs text-indigo-600">Jabatan: {r.requestedRole || "Guru"}</span>
          <span className={`ml-2 text-xs font-bold ${r.status === "disetujui" ? "text-emerald-600" : r.status === "ditolak" ? "text-red-600" : "text-amber-600"}`}>
            {r.status === "disetujui" ? "Disetujui" : r.status === "ditolak" ? "Ditolak" : "Menunggu"}
          </span>
        </div>
        {actions && <div className="flex gap-2 shrink-0">
          <button disabled={!!busy} onClick={() => approve(r)} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold disabled:opacity-50">
            <Check className="inline w-3 h-3 mr-1" />Setujui
          </button>
          <button disabled={!!busy} onClick={() => reject(r)} className="px-3 py-2 rounded-lg bg-red-600 text-white text-xs font-bold disabled:opacity-50">
            <X className="inline w-3 h-3 mr-1" />Tolak
          </button>
        </div>}
        {!actions && r.status === "ditolak" && <button disabled={!!busy} onClick={() => approve(r)} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold disabled:opacity-50">Setujui sekarang</button>}
      </div>
    ));

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-40 rounded-full bg-indigo-700 text-white px-4 py-3 shadow-xl flex items-center gap-2 font-bold text-sm"
      >
        <Users className="w-4 h-4" />
        Permintaan Anggota
        <span className="bg-white text-indigo-700 rounded-full px-2 py-0.5 text-xs">{pending.length}</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 p-3 flex items-center justify-center">
          <section className="bg-white dark:bg-slate-900 w-full max-w-3xl max-h-[88vh] overflow-auto rounded-2xl p-5 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h2 className="text-lg font-black dark:text-white">Panel Admin · Permintaan Anggota</h2>
                <p className="text-xs text-slate-500">Akun Admin: {ADMIN_EMAIL}</p>
              </div>
              <button onClick={() => setOpen(false)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"><X /></button>
            </div>
            {message && <p className="text-xs p-3 rounded-lg bg-blue-50 text-blue-700 mb-3">{message}</p>}
            <div className="space-y-6">
              <section>
                <h3 className="font-black dark:text-white mb-2">Menunggu Persetujuan ({pending.length})</h3>
                {loading ? <p className="text-sm text-slate-500 py-4 text-center">Memuat permintaan...</p> : renderRows(pending, true)}
              </section>
              <section>
                <h3 className="font-black dark:text-white mb-2">Sudah Disetujui ({approved.length})</h3>
                {renderRows(approved)}
              </section>
              <section>
                <h3 className="font-black dark:text-white mb-2">Ditolak ({rejected.length})</h3>
                {renderRows(rejected)}
              </section>
            </div>
          </section>
        </div>
      )}
    </>
  );
};
