import React, { useEffect, useState } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, db } from '../lib/firebase';
import { DataNilai, Siswa, Mapel } from '../types';
import { Award, Plus, Trash2, FileSpreadsheet, Printer } from 'lucide-react';
import Swal from 'sweetalert2';
import * as XLSX from 'xlsx';

interface NilaiMenuProps {
  currentUser: any;
}

export const NilaiMenu: React.FC<NilaiMenuProps> = ({ currentUser }) => {
  const [nilaiList, setNilaiList] = useState<DataNilai[]>([]);
  const [siswaList, setSiswaList] = useState<Siswa[]>([]);
  const [mapelList, setMapelList] = useState<Mapel[]>([]);
  const [loading, setLoading] = useState(true);

  const [kelas, setKelas] = useState('Kelas 10');
  const [mapel, setMapel] = useState('');
  const [jenis, setJenis] = useState<'Tugas 1' | 'Tugas 2' | 'UTS' | 'UAS' | 'Praktik' | 'Proyek'>('Tugas 1');
  const [idSiswa, setIdSiswa] = useState('');
  const [nilai, setNilai] = useState<number>(80);

  const fetchData = async () => {
    try {
      setLoading(true);
      const [nilaiSnap, siswaSnap, mapelSnap] = await Promise.all([
        getDocs(collection(db, 'data_nilai')),
        getDocs(collection(db, 'data_siswa')),
        getDocs(collection(db, 'mapel'))
      ]);
      setNilaiList(nilaiSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
      setSiswaList(siswaSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
      setMapelList(mapelSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
    } catch (err) {
      console.error('Error fetching nilai:', err);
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

    try {
      await addDoc(collection(db, 'data_nilai'), {
        waktu: new Date().toISOString().split('T')[0],
        jenis,
        mapel,
        kelas,
        idSiswa: student.id,
        namaSiswa: student.nama,
        nilai: Number(nilai),
        namaGuru: currentUser?.displayName || currentUser?.email || 'Guru'
      });
      Swal.fire('Berhasil', 'Nilai berhasil disimpan.', 'success');
      fetchData();
    } catch (err: any) {
      Swal.fire('Gagal', err.message, 'error');
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    const res = await Swal.fire({ title: 'Hapus nilai?', icon: 'warning', showCancelButton: true });
    if (res.isConfirmed) {
      await deleteDoc(doc(db, 'data_nilai', id));
      fetchData();
    }
  };

  const exportExcel = () => {
    const ws = XLSX.utils.json_to_sheet(nilaiList.map((n, i) => ({
      No: i + 1,
      Tanggal: n.waktu,
      Kelas: n.kelas,
      Mapel: n.mapel,
      Siswa: n.namaSiswa,
      Jenis: n.jenis,
      Nilai: n.nilai
    })));
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, 'Rekap Nilai');
    XLSX.writeFile(wb, 'Rekap_Nilai_PKBM.xlsx');
  };

  const filteredSiswa = siswaList.filter(s => s.kelas === kelas);

  return (
    <div className="p-8 space-y-8 bg-slate-950 min-h-screen text-white">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Award className="w-7 h-7 text-indigo-400" /> Data & Rekap Nilai Siswa
          </h1>
          <p className="text-slate-400 text-sm mt-1">Kelola nilai tugas, UTS, UAS, dan asesmen peserta didik.</p>
        </div>
        <button
          onClick={exportExcel}
          className="flex items-center gap-2 bg-emerald-600 hover:bg-emerald-500 font-semibold px-4 py-2.5 rounded-xl text-sm transition shadow-lg shadow-emerald-600/20"
        >
          <FileSpreadsheet className="w-4 h-4" /> Ekspor Excel
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-400" /> Input Nilai Siswa
          </h2>
          <form onSubmit={handleAdd} className="space-y-4">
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
                <label className="block text-xs font-semibold text-slate-300 mb-1">Jenis Asesmen</label>
                <select
                  value={jenis}
                  onChange={(e) => setJenis(e.target.value as any)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="Tugas 1">Tugas 1</option>
                  <option value="Tugas 2">Tugas 2</option>
                  <option value="UTS">UTS</option>
                  <option value="UAS">UAS</option>
                  <option value="Praktik">Praktik</option>
                  <option value="Proyek">Proyek</option>
                </select>
              </div>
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
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Siswa</label>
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
              <label className="block text-xs font-semibold text-slate-300 mb-1">Nilai (0 - 100)</label>
              <input
                type="number"
                min="0"
                max="100"
                value={nilai}
                onChange={(e) => setNilai(Number(e.target.value))}
                required
                className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 font-semibold py-2.5 px-4 rounded-xl transition shadow-lg shadow-indigo-600/30 text-sm flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" /> Simpan Nilai
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Award className="w-5 h-5 text-indigo-400" /> Daftar Nilai Siswa
          </h2>
          <div className="overflow-x-auto max-h-[600px] overflow-y-auto custom-scrollbar">
            <table className="w-full text-left text-sm text-slate-300">
              <thead className="bg-slate-800/50 text-slate-400 uppercase text-xs font-semibold sticky top-0">
                <tr>
                  <th className="py-3 px-4">Siswa</th>
                  <th className="py-3 px-4">Mapel</th>
                  <th className="py-3 px-4">Jenis</th>
                  <th className="py-3 px-4">Nilai</th>
                  <th className="py-3 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60">
                {loading ? (
                  <tr><td colSpan={5} className="text-center py-8 text-slate-500">Memuat data nilai...</td></tr>
                ) : nilaiList.length === 0 ? (
                  <tr><td colSpan={5} className="text-center py-8 text-slate-500">Belum ada nilai tersimpan.</td></tr>
                ) : (
                  nilaiList.map((n) => (
                    <tr key={n.id} className="hover:bg-slate-800/40 transition">
                      <td className="py-3 px-4 font-semibold text-white">{n.namaSiswa} <span className="block text-xs text-slate-400">{n.kelas}</span></td>
                      <td className="py-3 px-4">{n.mapel}</td>
                      <td className="py-3 px-4">
                        <span className="px-2.5 py-1 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                          {n.jenis}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-bold text-amber-400 text-base">{n.nilai}</td>
                      <td className="py-3 px-4 text-center">
                        <button
                          onClick={() => handleDelete(n.id)}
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
