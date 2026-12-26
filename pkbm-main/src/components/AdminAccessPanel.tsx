import React, { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import {
  firestore,
  auth,
  ADMIN_EMAIL,
  approveAccessRequest,
  rejectAccessRequest,
  deactivateUserAccount,
  reactivateUserAccount,
  AccessProfile
} from "../lib/firebase";
import { Check, X, Users } from "lucide-react";

type Request = {
  uid: string;
  email: string;
  name: string;
  requestedRole: string;
  status: string;
};

export const AdminAccessPanel: React.FC = () => {
  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<Request[]>([]);
  const [users, setUsers] = useState<AccessProfile[]>([]);
  const [busy, setBusy] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    let cancelled = false;
    let unsubscribeRequests: (() => void) | undefined;
    let unsubscribeUsers: (() => void) | undefined;

    const start = async () => {
      try {
        const user = auth.currentUser;
        if (!user) {
          setMessage("Sesi Admin belum aktif. Silakan keluar lalu masuk kembali.");
          return;
        }

        if ((user.email || "").trim().toLowerCase() !== ADMIN_EMAIL || !user.emailVerified) {
          setMessage("Panel ini hanya untuk Admin Utama dengan email terverifikasi.");
          return;
        }

        await user.getIdToken(true);
        if (cancelled) return;

        unsubscribeRequests = onSnapshot(
          collection(firestore, "access_requests"),
          (snap) => {
            setItems(snap.docs.map((d) => ({ uid: d.id, ...d.data() } as Request)));
            setMessage("");
          },
          (e) => setMessage("Gagal memuat permintaan anggota: " + e.message)
        );

        unsubscribeUsers = onSnapshot(
          collection(firestore, "users"),
          (snap) => {
            setUsers(snap.docs.map((d) => ({ uid: d.id, ...d.data() } as AccessProfile)));
            setMessage("");
          },
          (e) => setMessage("Gagal memuat daftar akun: " + e.message)
        );
      } catch (e: any) {
        if (!cancelled) setMessage(e?.message || "Gagal menyiapkan panel Admin.");
      }
    };

    start();
    return () => {
      cancelled = true;
      unsubscribeRequests?.();
      unsubscribeUsers?.();
    };
  }, []);

  const pending = items.filter((x) => x.status === "pending");
  const rejected = items.filter((x) => x.status === "rejected");

  const members = users.filter(
    (u) => u.uid !== auth.currentUser?.uid && (u.email || "").toLowerCase() !== ADMIN_EMAIL
  );
  const activeMembers = members.filter((u) => u.status === "approved");
  const disabledMembers = members.filter((u) => u.status === "disabled");

  const approve = async (r: Request) => {
    const role = window.prompt("Tetapkan jabatan anggota:", r.requestedRole || "Guru");
    if (!role) return;
    setBusy(r.uid);
    setMessage("");
    try {
      await approveAccessRequest(r.uid, r.email, r.name, role);
      setMessage(`Akses ${r.email} diaktifkan.`);
    } catch (e: any) {
      setMessage(e?.message || "Gagal mengaktifkan akun.");
    } finally {
      setBusy("");
    }
  };

  const reject = async (r: Request) => {
    if (!window.confirm(`Tolak permintaan ${r.email}?`)) return;
    setBusy(r.uid);
    try {
      await rejectAccessRequest(r.uid);
      setMessage(`Permintaan ${r.email} ditolak.`);
    } catch (e: any) {
      setMessage(e?.message || "Gagal menolak.");
    } finally {
      setBusy("");
    }
  };

  const deactivate = async (u: AccessProfile) => {
    if (!window.confirm(`Nonaktifkan akun ${u.email}?`)) return;
    setBusy(u.uid);
    try {
      await deactivateUserAccount(u.uid, u.email, u.name, u.role);
      setMessage(`Akun ${u.email} dinonaktifkan.`);
    } catch (e: any) {
      setMessage(e?.message || "Gagal menonaktifkan akun.");
    } finally {
      setBusy("");
    }
  };

  const reactivate = async (u: AccessProfile) => {
    if (!window.confirm(`Aktifkan kembali akun ${u.email}?`)) return;
    setBusy(u.uid);
    try {
      await reactivateUserAccount(u.uid, u.email, u.name, u.role);
      setMessage(`Akun ${u.email} diaktifkan kembali.`);
    } catch (e: any) {
      setMessage(e?.message || "Gagal mengaktifkan akun.");
    } finally {
      setBusy("");
    }
  };

  const badge = (status?: string) => {
    if (status === "approved") return <span className="text-xs px-2 py-1 rounded-full bg-emerald-100 text-emerald-700 font-bold">Aktif</span>;
    if (status === "disabled") return <span className="text-xs px-2 py-1 rounded-full bg-red-100 text-red-700 font-bold">Nonaktif</span>;
    if (status === "rejected") return <span className="text-xs px-2 py-1 rounded-full bg-slate-200 text-slate-600 font-bold">Ditolak</span>;
    return <span className="text-xs px-2 py-1 rounded-full bg-amber-100 text-amber-700 font-bold">Menunggu</span>;
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-5 right-5 z-40 rounded-full bg-indigo-700 text-white px-4 py-3 shadow-xl flex items-center gap-2 font-bold text-sm"
      >
        <Users className="w-4 h-4" />
        Hak Akses
        <span className="bg-white text-indigo-700 rounded-full px-2 py-0.5 text-xs">
          {pending.length}
        </span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 bg-black/50 p-3 flex items-center justify-center">
          <section className="bg-white dark:bg-slate-900 w-full max-w-3xl max-h-[88vh] overflow-auto rounded-2xl p-5 shadow-2xl">
            <div className="flex justify-between items-center mb-4">
              <div>
                <h2 className="text-lg font-black dark:text-white">Panel Hak Akses Akun</h2>
                <p className="text-xs text-slate-500">
                  Hanya Admin Utama yang dapat mengaktifkan atau menonaktifkan akun.
                </p>
              </div>
              <button onClick={() => setOpen(false)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800">
                <X />
              </button>
            </div>

            {message && <p className="text-xs p-3 rounded-lg bg-blue-50 text-blue-700 mb-3">{message}</p>}

            <div className="space-y-6">
              <section>
                <h3 className="font-black dark:text-white mb-2">Menunggu Persetujuan</h3>
                {pending.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">Tidak ada permintaan yang menunggu.</p>
                ) : (
                  pending.map((r) => (
                    <div key={r.uid} className="border dark:border-slate-700 rounded-xl p-3 mb-3 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                      <div className="min-w-0">
                        <b className="block text-sm dark:text-white">{r.name || "Nama belum diisi"}</b>
                        <span className="block text-xs text-slate-500 break-all">{r.email}</span>
                        <span className="text-xs text-indigo-600">Meminta: {r.requestedRole || "Guru"}</span>
                      </div>
                      <div className="flex gap-2">
                        <button disabled={!!busy} onClick={() => approve(r)} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold disabled:opacity-50">
                          <Check className="inline w-3 h-3 mr-1" />Aktifkan
                        </button>
                        <button disabled={!!busy} onClick={() => reject(r)} className="px-3 py-2 rounded-lg bg-red-600 text-white text-xs font-bold disabled:opacity-50">
                          <X className="inline w-3 h-3 mr-1" />Tolak
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </section>

              <section>
                <h3 className="font-black dark:text-white mb-2">Akun Anggota</h3>
                {activeMembers.length === 0 && disabledMembers.length === 0 ? (
                  <p className="text-sm text-slate-500 py-4 text-center">Belum ada akun anggota.</p>
                ) : (
                  [...activeMembers, ...disabledMembers].map((u) => (
                    <div key={u.uid} className="border dark:border-slate-700 rounded-xl p-3 mb-3 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                      <div className="min-w-0">
                        <b className="block text-sm dark:text-white">{u.name || "Tanpa nama"}</b>
                        <span className="block text-xs text-slate-500 break-all">{u.email}</span>
                        <div className="mt-1 flex gap-2 items-center">
                          <span className="text-xs text-indigo-600">{u.role || "Guru"}</span>
                          {badge(u.status)}
                        </div>
                      </div>
                      <div>
                        {u.status === "approved" ? (
                          <button disabled={!!busy} onClick={() => deactivate(u)} className="px-3 py-2 rounded-lg bg-red-600 text-white text-xs font-bold disabled:opacity-50">
                            Nonaktifkan
                          </button>
                        ) : (
                          <button disabled={!!busy} onClick={() => reactivate(u)} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold disabled:opacity-50">
                            Aktifkan Kembali
                          </button>
                        )}
                      </div>
                    </div>
                  ))
                )}
              </section>

              {rejected.length > 0 && (
                <section>
                  <h3 className="font-black dark:text-white mb-2">Permintaan Ditolak</h3>
                  {rejected.map((r) => (
                    <div key={r.uid} className="border dark:border-slate-700 rounded-xl p-3 mb-3 flex flex-col sm:flex-row sm:items-center gap-3 justify-between">
                      <div className="min-w-0">
                        <b className="block text-sm dark:text-white">{r.name || "Nama belum diisi"}</b>
                        <span className="block text-xs text-slate-500 break-all">{r.email}</span>
                        <div className="mt-1">{badge(r.status)}</div>
                      </div>
                      <button disabled={!!busy} onClick={() => approve(r)} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold disabled:opacity-50">
                        Aktifkan
                      </button>
                    </div>
                  ))}
                </section>
              )}
            </div>
          </section>
        </div>
      )}
    </>
  );
};
