import React, { useEffect, useState } from 'react';
import { collection, getDocs, updateDoc, doc, db, ADMIN_EMAIL } from '../lib/firebase';
import { UserApproval } from '../types';
import { UserCheck, ShieldCheck, CheckCircle, XCircle, AlertCircle } from 'lucide-react';
import Swal from 'sweetalert2';

interface AktivasiAkunMenuProps {
  currentUser: any;
}

export const AktivasiAkunMenu: React.FC<AktivasiAkunMenuProps> = ({ currentUser }) => {
  const [accounts, setAccounts] = useState<UserApproval[]>([]);
  const [loading, setLoading] = useState(true);

  const isAdmin = currentUser?.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();

  const fetchAccounts = async () => {
    try {
      setLoading(true);
      const snapshot = await getDocs(collection(db, 'user_approvals'));
      const list: UserApproval[] = snapshot.docs.map(d => ({
        id: d.id,
        ...(d.data() as any)
      }));
      setAccounts(list);
    } catch (err) {
      console.error('Error fetching accounts:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAccounts();
  }, []);

  const handleUpdateStatus = async (id: string, newStatus: 'AKTIF' | 'NON AKTIF') => {
    try {
      await updateDoc(doc(db, 'user_approvals', id), {
        status: newStatus,
        updatedAt: Date.now()
      });
      Swal.fire('Berhasil', `Status akun diubah menjadi ${newStatus}.`, 'success');
      fetchAccounts();
    } catch (err: any) {
      Swal.fire('Gagal', err.message, 'error');
    }
  };

  return (
    <div className="p-8 space-y-8 bg-slate-950 min-h-screen text-white">
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <UserCheck className="w-7 h-7 text-indigo-400" /> Penerimaan & Hak Akses Akun Guru
          </h1>
          <p className="text-slate-400 text-sm mt-1">Kelola perizinan dan aktivasi akun guru pengajar pada platform.</p>
        </div>
        <div className="hidden sm:flex items-center gap-2 bg-indigo-500/20 px-3 py-1.5 rounded-xl border border-indigo-500/30 text-xs font-semibold text-indigo-300">
          <ShieldCheck className="w-4 h-4 text-emerald-400" /> Admin Utama: {ADMIN_EMAIL}
        </div>
      </div>

      {!isAdmin && (
        <div className="bg-amber-500/10 border border-amber-500/30 rounded-3xl p-6 flex items-center gap-4 text-amber-300">
          <AlertCircle className="w-6 h-6 flex-shrink-0" />
          <p className="text-sm">
            Anda login sebagai <strong>{currentUser?.email}</strong>. Hanya Admin Utama ({ADMIN_EMAIL}) yang dapat mengubah status aktivasi akun guru.
          </p>
        </div>
      )}

      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
        <h2 className="text-lg font-bold flex items-center gap-2">
          <UserCheck className="w-5 h-5 text-indigo-400" /> Daftar Pengguna & Permintaan Akses
        </h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm text-slate-300">
            <thead className="bg-slate-800/50 text-slate-400 uppercase text-xs font-semibold border-b border-slate-800">
              <tr>
                <th className="py-3.5 px-4">Nama Pengajar</th>
                <th className="py-3.5 px-4">Email</th>
                <th className="py-3.5 px-4">Peran</th>
                <th className="py-3.5 px-4">Status</th>
                <th className="py-3.5 px-4 text-center w-40">Otorisasi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-800/60">
              {loading ? (
                <tr><td colSpan={5} className="text-center py-8 text-slate-500">Memuat daftar akun...</td></tr>
              ) : accounts.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-8 text-slate-500">Belum ada permintaan akun terdaftar.</td></tr>
              ) : (
                accounts.map((acc) => {
                  const isMainAdmin = acc.email?.toLowerCase() === ADMIN_EMAIL.toLowerCase();
                  return (
                    <tr key={acc.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3.5 px-4 font-semibold text-white flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-slate-700 overflow-hidden flex items-center justify-center font-bold text-xs">
                          {acc.photoURL ? (
                            <img src={acc.photoURL} alt="" className="w-full h-full object-cover" />
                          ) : (
                            (acc.name || acc.email || 'G')[0].toUpperCase()
                          )}
                        </div>
                        <span>{acc.name || 'Guru Pengajar'}</span>
                      </td>
                      <td className="py-3.5 px-4 text-indigo-300 font-mono">{acc.email}</td>
                      <td className="py-3.5 px-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-medium bg-slate-800 text-slate-300 border border-slate-700">
                          {isMainAdmin ? 'Admin Utama' : (acc.role || 'Guru')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          acc.status === 'AKTIF' || isMainAdmin ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                          acc.status === 'MENUNGGU' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                          'bg-red-500/20 text-red-300 border border-red-500/30'
                        }`}>
                          {isMainAdmin ? 'AKTIF' : (acc.status || 'MENUNGGU')}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-center">
                        {isMainAdmin ? (
                          <span className="text-xs text-slate-500 italic">Dilindungi</span>
                        ) : isAdmin ? (
                          <div className="flex items-center justify-center gap-2">
                            {acc.status !== 'AKTIF' && (
                              <button
                                onClick={() => handleUpdateStatus(acc.id, 'AKTIF')}
                                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold transition"
                              >
                                <CheckCircle className="w-3.5 h-3.5" /> Aktifkan
                              </button>
                            )}
                            {acc.status !== 'NON AKTIF' && (
                              <button
                                onClick={() => handleUpdateStatus(acc.id, 'NON AKTIF')}
                                className="flex items-center gap-1 px-3 py-1.5 rounded-lg bg-red-600 hover:bg-red-500 text-white text-xs font-semibold transition"
                              >
                                <XCircle className="w-3.5 h-3.5" /> Nonaktifkan
                              </button>
                            )}
                          </div>
                        ) : (
                          <span className="text-xs text-slate-500">Akses Terbatas</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
