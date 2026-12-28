import React, { useEffect, useState } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, db } from '../lib/firebase';
import { LogAbsensi, Siswa, Mapel } from '../types';
import { CheckSquare, Calendar, Plus, Trash2 } from 'lucide-react';
import Swal from 'sweetalert2';

interface AbsensiMenuProps {
  currentUser: any;
}

export const AbsensiMenu: React.FC<AbsensiMenuProps> = ({ currentUser }) => {
  const [absensiList, setAbsensiList] = useState<LogAbsensi[]>([]);
  const [siswaList, setSiswaList] = useState<Siswa[]>([]);
  const [mapelList, setMapelList] = useState<Mapel[]>([]);
  const [loading, setLoading] = useState(true);

  const [tanggal, setTanggal] = useState(new Date().toISOString().split('T')[0]);
  const [kelas, setKelas] = useState('Kelas 10');
  const [mapel, setMapel] = useState('');
  const [idSiswa, setIdSiswa] = useState('');
  const [status, setStatus] = useState<'Hadir' | 'Sakit' | 'Izin' | 'Alpa'>('Hadir');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [absSnap, siswaSnap, mapelSnap] = await Promise.all([
        getDocs(collection(db, 'log_absensi')),
        getDocs(collection(db, 'data_siswa')),
        getDocs(collection(db, 'mapel'))
      ]);
      setAbsensiList(absSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
      setSiswaList(siswaSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
      setMapelList(mapelSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
    } catch (err) {
      console.error('Error fetching absensi:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    const student = siswaList.find(s => s.id === idSiswa);
    if (!student || !mapel) {
      Swal.fire('Peringatan', 'Pilih siswa dan mata pelajaran.', 'warning');
      return;
    }

    const dateObj = new Date(tanggal);
    const bulan = String(dateObj.getMonth() + 1);
    const tahun = String(dateObj.getFullYear());

    try {
      await addDoc(collection(db, 'log_absensi'), {
        tanggal,
        kelas,
        mapel,
        idSiswa: student.id,
        namaSiswa: student.nama,
        status,
        bulan,
        tahun,
        namaGuru: currentUser?.displayName || currentUser?.email || 'Guru'
      });
      Swal.fire('Berhasil', 'Absensi berhasil dicatat.', 'success');
      fetchData();
    } catch (err: any) {
      Swal.fire('Gagal', err.message, 'error');
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    const res = await Swal.fire({ title: 'Hapus absensi?', icon: 'warning', showCancelButton: true });
    if (res.isConfirmed) {
      await deleteDoc(doc(db, 'log_absensi', id));
      fetchData();
    }
  };

  const filteredSiswa = siswaList.filter(s => s.kelas === kelas);

  return (
    <div className="p-8 space-y-8 bg-slate-950 min-h-screen text-white">
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <CheckSquare className="w-7 h-7 text-indigo-400" /> Log Absensi Siswa
        </h1>
        <p className="text-slate-400 text-sm mt-1">Pencatatan kehadiran harian peserta didik per mata pelajaran.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-400" /> Catat Kehadiran
          </h2>
          <form onSubmit={handleAdd} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Tanggal</label>
              <input
                type="date"
                value={tanggal}
                onChange={(e) => setTanggal(e.target.value)}
                required
                className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Kelas</label>
                <select
                  value={kelas}
                  onChange={(e) => {
                    setKelas(e.target.value);
                    setIdSiswa('');
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="Kelas 10">Kelas 10</option>
                  <option value="Kelas 11">Kelas 11</option>
                  <option value="Kelas 12">Kelas 12</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Mata Pelajaran</label>
                <select
                  value={mapel}
                  onChange={(e) => setMapel(e.target.value)}
                  required
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Pilih Mapel</option>
                  {mapelList.map(m => (
                    <option key={m.id} value={m.namaMapel}>{m.namaMapel}</option>
                  ))}
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Siswa</label>
              <select
                value={idSiswa}
                onChange={(e) => setIdSiswa(e.target.value)}
                required
                className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="">Pilih Siswa</option>
                {filteredSiswa.map(s => (
                  <option key={s.id} value={s.id}>{s.nama} ({s.NISN})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Status Kehadiran</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value as any)}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="Hadir">Hadir</option>
                <option value="Sakit">Sakit</option>
                <option value="Izin">Izin</option>
                <option value="Alpa">Alpa</option>
              </select>
            </div>
            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 font-semibold py-2.5 px-4 rounded-xl transition shadow-lg shadow-indigo-600/30 text-sm flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" /> Simpan Absensi
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <CheckSquare className="w-5 h-5 text-indigo-400" /> Riwayat Kehadiran Siswa
          </h2>
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto custom-scrollbar">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-800/50 text-slate-400 uppercase text-xs font-semibold sticky top-0">
                <tr>
                  <th className="py-3 px-4">Tanggal</th>
                  <th className="py-3 px-4">Siswa</th>
                  <th className="py-3 px-4">Kelas</th>
                  <th className="py-3 px-4">Mapel</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {loading ? (
                  <tr><td colSpan={6} className="text-center py-8 text-slate-500">Memuat absensi...</td></tr>
                ) : absensiList.length === 0 ? (
                  <tr><td colSpan={6} className="text-center py-8 text-slate-500">Belum ada data absensi.</td></tr>
                ) : (
                  absensiList.map((a) => (
                    <tr key={a.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4">{a.tanggal}</td>
                      <td className="py-3 px-4 font-semibold text-white">{a.namaSiswa}</td>
                      <td className="py-3 px-4">{a.kelas}</td>
                      <td className="py-3 px-4">{a.mapel}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2.5 py-1 rounded-full text-xs font-semibold ${
                          a.status === 'Hadir' ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' :
                          a.status === 'Sakit' ? 'bg-blue-500/20 text-blue-300 border border-blue-500/30' :
                          a.status === 'Izin' ? 'bg-amber-500/20 text-amber-300 border border-amber-500/30' :
                          'bg-red-500/20 text-red-300 border border-red-500/30'
                        }`}>
                          {a.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleDelete(a.id)}
                          className="p-1.5 bg-slate-800 hover:bg-red-600 text-slate-300 hover:text-white rounded-lg transition"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
