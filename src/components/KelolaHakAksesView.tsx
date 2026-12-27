import React, { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  updateDoc,
} from 'firebase/firestore';
import { db } from '../lib/firebase';

interface AkunApproval {
  id: string;
  email: string;
  name?: string;
  role?: string;
  reason?: string;
  status: 'MENUNGGU' | 'AKTIF' | string;
}

export default function KelolaHakAksesView() {
  const [daftarAkun, setDaftarAkun] = useState<AkunApproval[]>([]);
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    const unsubscribe = onSnapshot(
      collection(db, 'user_approvals'),
      (snap) => {
        const data = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<AkunApproval, 'id'>),
        }));
        setDaftarAkun(data);
        setLoading(false);
        setErrorMsg('');
      },
      (err) => {
        console.error(err);
        setErrorMsg('Gagal memuat data. Pastikan login sebagai admin (abishaqdaf@gmail.com).');
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  const aktifkanAkun = async (id: string) => {
    try {
      await updateDoc(doc(db, 'user_approvals', id), {
        status: 'AKTIF',
      });
    } catch (err) {
      console.error(err);
      alert('Gagal mengaktifkan akun.');
    }
  };

  const hapusAkun = async (id: string) => {
    if (!window.confirm('Yakin hapus permohonan akun ini?')) return;
    try {
      await deleteDoc(doc(db, 'user_approvals', id));
    } catch (err) {
      console.error(err);
      alert('Gagal menghapus permohonan.');
    }
  };

  if (loading) {
    return <div className="p-6 text-sm text-gray-500">Memuat daftar akun...</div>;
  }

  return (
    <div className="p-6 space-y-4">
      <h2 className="text-xl font-bold">Aktivasi Akun Anggota</h2>

      {errorMsg && (
        <div className="p-3 rounded bg-red-50 text-red-700 text-sm border border-red-200">
          {errorMsg}
        </div>
      )}

      {daftarAkun.length === 0 ? (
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
                <th className="py-2.5 px-4">Alasan</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {daftarAkun.map((item) => (
                <tr key={item.id}>
                  <td className="py-2.5 px-4 font-medium">{item.name || '-'}</td>
                  <td className="py-2.5 px-4">{item.email}</td>
                  <td className="py-2.5 px-4">{item.role || 'GURU'}</td>
                  <td className="py-2.5 px-4">{item.reason || '-'}</td>
                  <td className="py-2.5 px-4">
                    <span
                      className={`px-2 py-0.5 rounded text-xs font-semibold ${
                        item.status === 'AKTIF'
                          ? 'bg-green-100 text-green-800'
                          : 'bg-yellow-100 text-yellow-800'
                      }`}
                    >
                      {item.status}
                    </span>
                  </td>
                  <td className="py-2.5 px-4 flex gap-2">
                    {item.status !== 'AKTIF' && (
                      <button
                        type="button"
                        onClick={() => aktifkanAkun(item.id)}
                        className="px-3 py-1 rounded bg-green-600 text-white text-xs font-medium hover:bg-green-700"
                      >
                        Aktifkan
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => hapusAkun(item.id)}
                      className="px-3 py-1 rounded bg-red-600 text-white text-xs font-medium hover:bg-red-700"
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
