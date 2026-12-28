import React, { useCallback, useEffect, useState } from "react";
import { auth, subscribeUserApprovals, updateUserApprovalStatus } from "../lib/firebase";
import { RefreshCw, ShieldCheck, UserCheck, UserX, Clock3, AlertCircle } from "lucide-react";

type Account = {
  uid: string;
  email: string;
  name?: string;
  photoURL?: string;
  createdAt?: number | null;
  lastLoginAt?: number | null;
  status: "MENUNGGU" | "AKTIF" | "NON AKTIF";
  role?: string;
  isAdmin?: boolean;
};

export function AktivasiAkunMenu() {
  const [authAccounts, setAuthAccounts] = useState<Account[]>([]);
  const [approvals, setApprovals] = useState<any[]>([]);
  const [apiWarning, setApiWarning] = useState("");
  const [loading, setLoading] = useState(true);
  const [busyUid, setBusyUid] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [filter, setFilter] = useState("SEMUA");

  const loadAccounts = useCallback(async () => {
    setLoading(true);
    setError("");
    setNotice("");
    try {
      const currentUser = auth.currentUser;
      if (!currentUser) throw new Error("Sesi admin tidak ditemukan. Silakan keluar lalu masuk kembali.");
      const idToken = await currentUser.getIdToken(true);
      const response = await fetch("/api/admin/accounts", {
        headers: { Authorization: `Bearer ${idToken}` },
        cache: "no-store",
      });
      const data = await response.json().catch(() => null);
      if (!response.ok || !data?.accounts) throw new Error(data?.error || `Endpoint /api/admin/accounts tidak tersedia (${response.status}).`);
      setAuthAccounts(data.accounts);
      setApiWarning("");
    } catch (err: any) {
      setAuthAccounts([]);
      setApiWarning(err?.message || "Gagal menghubungi server penerimaan akun.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAccounts();
  }, [loadAccounts]);

  // Pengajuan akun dibaca realtime dari Firestore, jadi pendaftar baru langsung muncul.
  useEffect(() => subscribeUserApprovals(
    setApprovals,
    (err) => setError(`Gagal membaca pengajuan akun: ${err?.message || err}`)
  ), []);

  // Gabungkan akun Authentication (jika server tersedia) dengan pengajuan di Firestore.
  const merged = new Map<string, Account>(authAccounts.map((item) => [item.uid, item]));
  for (const item of approvals) {
    const existing = merged.get(item.id);
    if (existing?.isAdmin) continue;
    merged.set(item.id, {
      ...existing,
      uid: item.id,
      email: item.email || existing?.email || "",
      name: item.name || existing?.name,
      photoURL: item.photoURL || existing?.photoURL,
      createdAt: existing?.createdAt || item.requestedAt,
      status: item.status || "MENUNGGU",
      role: item.role || existing?.role,
    });
  }
  const accounts = Array.from(merged.values()).sort((a, b) => Number(b.createdAt || 0) - Number(a.createdAt || 0));

  const changeStatus = async (account: Account, status: "AKTIF" | "NON AKTIF") => {
    if (account.isAdmin) return;
    const prompt = status === "AKTIF"
      ? `Aktifkan akun ${account.email}?`
      : `Nonaktifkan akun ${account.email}?`;
    if (!window.confirm(prompt)) return;

    setBusyUid(account.uid);
    setError("");
    setNotice("");
    try {
      if (approvals.some((item) => item.id === account.uid)) {
        await updateUserApprovalStatus(account.uid, status);
      } else {
        const currentUser = auth.currentUser;
        if (!currentUser) throw new Error("Sesi admin berakhir. Silakan masuk kembali.");
        const idToken = await currentUser.getIdToken(true);
        const response = await fetch("/api/admin/accounts", {
          method: "PATCH",
          headers: {
            Authorization: `Bearer ${idToken}`,
            "Content-Type": "application/json",
          },
          body: JSON.stringify({ uid: account.uid, status }),
        });
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || "Gagal mengubah status akun.");
        setAuthAccounts((prev) => prev.map((item) => item.uid === account.uid ? { ...item, status } : item));
      }
      setNotice(`${account.email} berhasil diubah menjadi ${status}.`);
    } catch (err: any) {
      setError(err?.message || "Gagal mengubah status akun.");
    } finally {
      setBusyUid("");
    }
  };

  const filtered = accounts.filter((account) => filter === "SEMUA" || account.status === filter);
  const waiting = accounts.filter((account) => !account.isAdmin && account.status === "MENUNGGU").length;
  const active = accounts.filter((account) => account.status === "AKTIF").length;

  const dateLabel = (value?: number | null) => {
    if (!value) return "-";
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? "-" : date.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
  };

  return (
    <div className="space-y-5 p-1 sm:p-2">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-blue-600" />
              <h2 className="text-lg font-bold text-slate-800 dark:text-white">Penerimaan Akun Guru</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Akun yang mendaftar atau mengajukan akses tampil di halaman ini.
            </p>
          </div>
          <button
            type="button"
            onClick={loadAccounts}
            disabled={loading}
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 dark:border-slate-600 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            Muat Ulang
          </button>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="rounded-xl bg-slate-50 p-4 dark:bg-slate-900">
            <p className="text-xs text-slate-500">Total akun</p>
            <p className="mt-1 text-2xl font-bold text-slate-800 dark:text-white">{accounts.length}</p>
          </div>
          <div className="rounded-xl bg-amber-50 p-4 dark:bg-amber-950/30">
            <p className="text-xs text-amber-700 dark:text-amber-300">Menunggu aktivasi</p>
            <p className="mt-1 text-2xl font-bold text-amber-800 dark:text-amber-200">{waiting}</p>
          </div>
          <div className="rounded-xl bg-emerald-50 p-4 dark:bg-emerald-950/30">
            <p className="text-xs text-emerald-700 dark:text-emerald-300">Aktif</p>
            <p className="mt-1 text-2xl font-bold text-emerald-800 dark:text-emerald-200">{active}</p>
          </div>
        </div>
      </div>

      {error && (
        <div className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700 dark:border-red-900 dark:bg-red-950/30 dark:text-red-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      {apiWarning && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800 dark:border-amber-900 dark:bg-amber-950/30 dark:text-amber-200">
          Hanya pengajuan dari database yang ditampilkan. Daftar lengkap Authentication belum bisa dimuat: {apiWarning}
        </div>
      )}
      {notice && <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700 dark:border-emerald-900 dark:bg-emerald-950/30 dark:text-emerald-300">{notice}</div>}

      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 p-4 dark:border-slate-700">
          <h3 className="font-bold text-slate-800 dark:text-white">Daftar Akun Terdaftar</h3>
          <select
            value={filter}
            onChange={(event) => setFilter(event.target.value)}
            className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 dark:border-slate-600 dark:bg-slate-900 dark:text-slate-200"
          >
            <option value="SEMUA">Semua Status</option>
            <option value="MENUNGGU">Menunggu</option>
            <option value="AKTIF">Aktif</option>
            <option value="NON AKTIF">Nonaktif</option>
          </select>
        </div>

        {loading && accounts.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">Memuat daftar akun...</div>
        ) : filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">Tidak ada akun pada kategori ini.</div>
        ) : (
          <div className="divide-y divide-slate-100 dark:divide-slate-700">
            {filtered.map((account) => (
              <div key={account.uid} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex min-w-0 items-center gap-3">
                  {account.photoURL ? (
                    <img src={account.photoURL} alt="" className="h-10 w-10 rounded-full object-cover" />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300">
                      <UserCheck className="h-5 w-5" />
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-slate-800 dark:text-white">{account.name || account.email || "Tanpa nama"}</p>
                    <p className="truncate text-xs text-slate-500 dark:text-slate-400">{account.email}</p>
                    <p className="mt-1 flex items-center gap-1 text-[11px] text-slate-400">
                      <Clock3 className="h-3 w-3" /> Terdaftar: {dateLabel(account.createdAt)}
                      {account.role ? ` · ${account.role}` : ""}
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:justify-end">
                  <span className={`rounded-full px-3 py-1 text-[11px] font-bold ${
                    account.status === "AKTIF"
                      ? "bg-emerald-100 text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300"
                      : account.status === "NON AKTIF"
                      ? "bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300"
                      : "bg-amber-100 text-amber-700 dark:bg-amber-950 dark:text-amber-300"
                  }`}>{account.isAdmin ? "ADMIN UTAMA" : account.status}</span>
                  {!account.isAdmin && account.status !== "AKTIF" && (
                    <button
                      type="button"
                      disabled={busyUid === account.uid}
                      onClick={() => changeStatus(account, "AKTIF")}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <UserCheck className="h-3.5 w-3.5" /> {busyUid === account.uid ? "Menyimpan..." : "Aktifkan"}
                    </button>
                  )}
                  {!account.isAdmin && account.status === "AKTIF" && (
                    <button
                      type="button"
                      disabled={busyUid === account.uid}
                      onClick={() => changeStatus(account, "NON AKTIF")}
                      className="inline-flex items-center gap-1 rounded-lg border border-red-200 px-3 py-2 text-xs font-bold text-red-700 hover:bg-red-50 disabled:opacity-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/30"
                    >
                      <UserX className="h-3.5 w-3.5" /> {busyUid === account.uid ? "Menyimpan..." : "Nonaktifkan"}
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default AktivasiAkunMenu;
