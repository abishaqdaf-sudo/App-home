import React, { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';

export interface AkunTerdaftar {
  id: string;
  email: string;
  name?: string;
  role?: string;
  reason?: string;
  status: string;
}

export function AktivasiAkunMenu() {
  const [akunList, setAkunList] = useState<AkunTerdaftar[]>([]);
  const [loading, setLoading] = useState(true);
  const [pesanError, setPesanError] = useState('');

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'user_approvals'),
      (snapshot) => {
        const items = snapshot.docs.map((item) => ({
          id: item.id,
          ...(item.data() as Omit<AkunTerdaftar, 'id'>),
        }));
        setAkunList(items);
        setLoading(false);
        setPesanError('');
      },
      (err) => {
        console.error(err);
        setPesanError('Gagal memuat data. Pastikan login memakai akun admin.');
        setLoading(false);
      }
    );

    return () => unsub();
  }, []);

  const handleAktifkan = async (id: string) => {
    try {
      await updateDoc(doc(db, 'user_approvals', id), {
        status: 'AKTIF',
      });
    } catch (err) {
      console.error(err);
      alert('Gagal mengaktifkan akun.');
    }
  };

  const handleTolakHapus = async (id: string) => {
    if (!window.confirm('Hapus pengajuan akun ini?')) return;
    try {
      await deleteDoc(doc(db, 'user_approvals', id));
    } catch (err) {
      console.error(err);
      alert('Gagal menghapus akun.');
    }
  };

  if (loading) {
    return <div className="p-6 text-sm text-gray-500">Memuat daftar akun...</div>;
  }

  return (
    <div className="p-6 space-y-4">
      <h2 className="text-xl font-bold">Aktivasi Akun Baru</h2>

      {pesanError && (
        <div className="p-3 rounded bg-red-50 text-red-700 text-sm border border-red-200">
          {pesanError}
        </div>
      )}

      {akunList.length === 0 ? (
        <div className="p-6 text-center text-sm text-gray-500 border border-dashed rounded">
          Belum ada akun yang mengajukan akses.
        </div>
      ) : (
        <div className="overflow-x-auto border rounded">
          <table className="min-w-full text-sm text-left">
            <thead className="bg-gray-100 border-b">
              <tr>
                <th className="py-2.5 px-4">Nama</th>
                <th className="py-2.5 px-4">Email</th>
                <th className="py-2.5 px-4">Role</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {akunList.map((akun) => (
                <tr key={akun.id}>
                  <td className="py-2.5 px-4 font-medium">{akun.name || '-'}</td>
                  <td className="py-2.5 px-4">{akun.email}</td>
                  <td className="py-2.5 px-4">{akun.role || 'GURU'}</td>
                  <td className="py-2.5 px-4">{akun.status}</td>
                  <td className="py-2.5 px-4 flex gap-2">
                    {akun.status !== 'AKTIF' && (
                      <button
                        type="button"
                        onClick={() => handleAktifkan(akun.id)}
                        className="px-3 py-1 rounded bg-green-600 text-white text-xs font-medium"
                      >
                        Aktifkan
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleTolakHapus(akun.id)}
                      className="px-3 py-1 rounded bg-red-600 text-white text-xs font-medium"
                    >
                      Hapus
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default AktivasiAkunMenu;
