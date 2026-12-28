import React, { useState, useEffect } from "react";
import { ShieldCheck, UserCheck, Clock, CheckCircle2, XCircle, Mail, User, AlertCircle, RefreshCw } from "lucide-react";
import { subscribeUserApprovals, updateUserApprovalStatus, getCurrentUserUid } from "../lib/firebase";
import { UserApproval } from "../types";
import { notifySimpanSuccess, notifySimpanError } from "../lib/swal";

export const KelolaHakAksesView: React.FC = () => {
  const [approvals, setApprovals] = useState<UserApproval[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<string>("ALL");

  useEffect(() => {
    setLoading(true);
    setError(null);
    const unsub = subscribeUserApprovals(
      (data) => {
        setApprovals(data);
        setLoading(false);
        setError(null);
      },
      (err) => {
        setLoading(false);
        const code = err?.code || "";
        if (code === "permission-denied") {
          setError(
            "Akses ke database ditolak (permission-denied). Pastikan Firestore Rules sudah di-deploy dan Anda masuk sebagai admin (abishaqdaf@gmail.com). Buka Console Firebase > Firestore > Rules, tempel rules dari file firestore.rules, lalu klik Publish."
          );
        } else {
          setError(err?.message || "Gagal memuat data pengajuan hak akses. Periksa koneksi internet lalu muat ulang halaman.");
        }
      }
    );
    return () => unsub();
  }, []);

  const handleStatusChange = async (emailId: string, newStatus: "MENUNGGU" | "AKTIF" | "NON AKTIF") => {
    try {
      await updateUserApprovalStatus(emailId, newStatus);
      notifySimpanSuccess(`Status akses berhasil diubah menjadi ${newStatus}`);
    } catch (err: any) {
      notifySimpanError(err?.message || "Gagal mengubah status akses.");
    }
  };

  const filteredApprovals = approvals.filter((item) => {
    if (filterStatus === "ALL") return true;
    return item.status === filterStatus;
  });

  return (
    <div className="space-y-6">
      {/* Header Title Card */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl p-6 shadow-xs border border-slate-200 dark:border-slate-800 flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold text-slate-800 dark:text-white flex items-center gap-2">
            <ShieldCheck className="w-5 h-5 text-blue-600" />
            Manajemen Hak Akses Akun Guru
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Kelola persetujuan dan aktivasi akun anggota yang ingin mengakses aplikasi Madrasah Dinniyah Darul Hikam.
          </p>
        </div>

        {/* Status Filter Tabs */}
        <div className="flex flex-wrap items-center gap-2">
          {["ALL", "MENUNGGU", "AKTIF", "NON AKTIF"].map((status) => (
            <button
              key={status}
              onClick={() => setFilterStatus(status)}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer ${
                filterStatus === status
                  ? "bg-blue-600 text-white shadow-sm"
                  : "bg-slate-100 dark:bg-slate-700/60 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700"
              }`}
            >
              {status === "ALL" ? "Semua Akun" : status}
            </button>
          ))}
        </div>
      </div>

      {/* Approvals Table / List */}
      <div className="bg-white dark:bg-slate-800 rounded-2xl shadow-xs border border-slate-200 dark:border-slate-800 overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-slate-500 flex items-center justify-center gap-2">
            <RefreshCw className="w-5 h-5 animate-spin text-blue-600" />
            <span className="text-xs font-semibold">Memuat daftar pengajuan akses...</span>
          </div>
        ) : error ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-red-50 dark:bg-red-950/50 text-red-600 dark:text-red-400 flex items-center justify-center mx-auto font-bold">
              <AlertCircle className="w-6 h-6" />
            </div>
            <p className="text-xs font-bold text-red-600 dark:text-red-400">Gagal memuat data hak akses.</p>
            <p className="text-[11px] text-slate-500 dark:text-slate-400 max-w-md mx-auto">{error}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-2 px-4 py-2 rounded-xl bg-blue-600 text-white text-xs font-bold hover:bg-blue-700 transition-colors cursor-pointer"
            >
              Muat Ulang Halaman
            </button>
          </div>
        ) : filteredApprovals.length === 0 ? (
          <div className="p-12 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/50 text-blue-600 dark:text-blue-400 flex items-center justify-center mx-auto font-bold">
              <UserCheck className="w-6 h-6" />
            </div>
            <p className="text-xs font-bold text-slate-700 dark:text-slate-300">Belum ada pengajuan hak akses.</p>
            <p className="text-[11px] text-slate-500">Anggota yang masuk melalui halaman login akan muncul di sini untuk diaktifkan.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                  <th className="p-4">Pengguna / Akun Gmail</th>
                  <th className="p-4">Tanggal Pengajuan</th>
                  <th className="p-4 text-center">Status Akses</th>
                  <th className="p-4 text-right">Aksi Aktivasi Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-700 text-xs">
                {filteredApprovals.map((item) => (
                  <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-700/30 transition-colors">
                    <td className="p-4">
                      <div className="flex items-center space-x-3">
                        {item.photoURL ? (
                          <img src={item.photoURL} alt="" className="w-9 h-9 rounded-full object-cover border" />
                        ) : (
                          <div className="w-9 h-9 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-600 dark:text-blue-300 font-bold flex items-center justify-center text-xs">
                            {item.name ? item.name.charAt(0).toUpperCase() : <User className="w-4 h-4" />}
                          </div>
                        )}
                        <div>
                          <p className="font-bold text-slate-900 dark:text-white">{item.name || "Tanpa Nama"}</p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400 font-mono flex items-center gap-1 mt-0.5">
                            <Mail className="w-3 h-3" />
                            {item.email}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="p-4 text-slate-600 dark:text-slate-300">
                      {item.requestedAt ? new Date(item.requestedAt).toLocaleString("id-ID", { dateStyle: "medium", timeStyle: "short" }) : "-"}
                    </td>
                    <td className="p-4 text-center">
                      <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide ${
                        item.status === "AKTIF"
                          ? "bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                          : item.status === "MENUNGGU"
                          ? "bg-amber-100 dark:bg-amber-950/60 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                          : "bg-red-100 dark:bg-red-950/60 text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                      }`}>
                        {item.status === "AKTIF" && <CheckCircle2 className="w-3 h-3" />}
                        {item.status === "MENUNGGU" && <Clock className="w-3 h-3" />}
                        {item.status === "NON AKTIF" && <XCircle className="w-3 h-3" />}
                        <span>{item.status}</span>
                      </span>
                    </td>
                    <td className="p-4 text-right">
                      <div className="inline-flex items-center space-x-1.5">
                        <button
                          type="button"
                          onClick={() => handleStatusChange(item.id, "AKTIF")}
                          disabled={item.status === "AKTIF"}
                          className={`px-3 py-1.5 rounded-xl font-bold text-[11px] transition-all cursor-pointer ${
                            item.status === "AKTIF"
                              ? "bg-emerald-600 text-white opacity-50 cursor-not-allowed"
                              : "bg-emerald-50 dark:bg-emerald-950/50 hover:bg-emerald-600 hover:text-white text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800"
                          }`}
                        >
                          AKTIF
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(item.id, "MENUNGGU")}
                          disabled={item.status === "MENUNGGU"}
                          className={`px-3 py-1.5 rounded-xl font-bold text-[11px] transition-all cursor-pointer ${
                            item.status === "MENUNGGU"
                              ? "bg-amber-500 text-white opacity-50 cursor-not-allowed"
                              : "bg-amber-50 dark:bg-amber-950/50 hover:bg-amber-500 hover:text-white text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
                          }`}
                        >
                          MENUNGGU
                        </button>
                        <button
                          type="button"
                          onClick={() => handleStatusChange(item.id, "NON AKTIF")}
                          disabled={item.status === "NON AKTIF"}
                          className={`px-3 py-1.5 rounded-xl font-bold text-[11px] transition-all cursor-pointer ${
                            item.status === "NON AKTIF"
                              ? "bg-red-600 text-white opacity-50 cursor-not-allowed"
                              : "bg-red-50 dark:bg-red-950/50 hover:bg-red-600 hover:text-white text-red-700 dark:text-red-300 border border-red-200 dark:border-red-800"
                          }`}
                        >
                          NON AKTIF
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
