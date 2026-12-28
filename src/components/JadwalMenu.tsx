import React, { useEffect, useState } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, db } from '../lib/firebase';
import { Mapel, Jadwal } from '../types';
import { BookOpen, Calendar, Plus, Trash2 } from 'lucide-react';
import Swal from 'sweetalert2';

export const JadwalMenu: React.FC = () => {
  const [mapelList, setMapelList] = useState<Mapel[]>([]);
  const [jadwalList, setJadwalList] = useState<Jadwal[]>([]);
  const [loading, setLoading] = useState(true);

  const [namaMapel, setNamaMapel] = useState('');
  const [semester, setSemester] = useState('Ganjil');
  const [tahunAjaran, setTahunAjaran] = useState('2025/2026');

  const [hari, setHari] = useState('Senin');
  const [jam, setJam] = useState('08:00 - 09:30');
  const [kelasJadwal, setKelasJadwal] = useState('Kelas 10');
  const [mapelJadwal, setMapelJadwal] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [mapelSnap, jadwalSnap] = await Promise.all([
        getDocs(collection(db, 'mapel')),
        getDocs(collection(db, 'jadwal'))
      ]);
      setMapelList(mapelSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
      setJadwalList(jadwalSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
    } catch (err) {
      console.error('Error fetching jadwal/mapel:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAddMapel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaMapel) return;
    try {
      await addDoc(collection(db, 'mapel'), { namaMapel, semester, tahunAjaran });
      setNamaMapel('');
      Swal.fire('Berhasil', 'Mata pelajaran ditambahkan.', 'success');
      fetchData();
    } catch (err: any) {
      Swal.fire('Gagal', err.message, 'error');
    }
  };

  const handleAddJadwal = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapelJadwal) {
      Swal.fire('Peringatan', 'Pilih mata pelajaran terlebih dahulu.', 'warning');
      return;
    }
    try {
      await addDoc(collection(db, 'jadwal'), { hari, jam, kelas: kelasJadwal, mapel: mapelJadwal });
      Swal.fire('Berhasil', 'Jadwal mengajar ditambahkan.', 'success');
      fetchData();
    } catch (err: any) {
      Swal.fire('Gagal', err.message, 'error');
    }
  };

  const handleDelete = async (coll: string, id?: string) => {
    if (!id) return;
    const res = await Swal.fire({ title: 'Hapus data?', icon: 'warning', showCancelButton: true });
    if (res.isConfirmed) {
      await deleteDoc(doc(db, coll, id));
      fetchData();
    }
  };

  return (
    <div className="p-8 space-y-8 bg-slate-950 min-h-screen text-white">
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <BookOpen className="w-7 h-7 text-indigo-400" /> Mata Pelajaran & Jadwal Mengajar
        </h1>
        <p className="text-slate-400 text-sm mt-1">Kelola kurikulum, mata pelajaran, dan jadwal kegiatan belajar.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Mata Pelajaran */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <BookOpen className="w-5 h-5 text-indigo-400" /> Tambah Mata Pelajaran
          </h2>
          <form onSubmit={handleAddMapel} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Mata Pelajaran</label>
              <input
                type="text"
                value={namaMapel}
                onChange={(e) => setNamaMapel(e.target.value)}
                placeholder="Contoh: Matematika Wajib"
                required
                className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Semester</label>
                <select
                  value={semester}
                  onChange={(e) => setSemester(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="Ganjil">Ganjil</option>
                  <option value="Genap">Genap</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Tahun Ajaran</label>
                <input
                  type="text"
                  value={tahunAjaran}
                  onChange={(e) => setTahunAjaran(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 font-semibold py-2.5 px-4 rounded-xl transition shadow-lg shadow-indigo-600/30 text-sm flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" /> Simpan Mata Pelajaran
            </button>
          </form>

          <div className="border-t border-slate-800 pt-4">
            <h3 className="text-sm font-semibold text-slate-400 mb-3">Daftar Mata Pelajaran</h3>
            <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar">
              {mapelList.map((m) => (
                <div key={m.id} className="flex items-center justify-between p-3 bg-slate-800/60 rounded-xl text-sm">
                  <div>
                    <p className="font-semibold text-white">{m.namaMapel}</p>
                    <p className="text-xs text-slate-400">Sem. {m.semester} • {m.tahunAjaran}</p>
                  </div>
                  <button
                    onClick={() => handleDelete('mapel', m.id)}
                    className="p-1.5 bg-slate-700 hover:bg-red-600 text-slate-300 hover:text-white rounded-lg transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Jadwal Mengajar */}
        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-6">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-400" /> Atur Jadwal Mengajar
          </h2>
          <form onSubmit={handleAddJadwal} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Hari</label>
                <select
                  value={hari}
                  onChange={(e) => setHari(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  {['Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'].map(h => (
                    <option key={h} value={h}>{h}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Jam Mengajar</label>
                <input
                  type="text"
                  value={jam}
                  onChange={(e) => setJam(e.target.value)}
                  placeholder="08:00 - 09:30"
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Kelas</label>
                <select
                  value={kelasJadwal}
                  onChange={(e) => setKelasJadwal(e.target.value)}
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
                  value={mapelJadwal}
                  onChange={(e) => setMapelJadwal(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="">Pilih Mapel</option>
                  {mapelList.map(m => (
                    <option key={m.id} value={m.namaMapel}>{m.namaMapel}</option>
                  ))}
                </select>
              </div>
            </div>
            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 font-semibold py-2.5 px-4 rounded-xl transition shadow-lg shadow-indigo-600/30 text-sm flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" /> Simpan Jadwal
            </button>
          </form>

          <div className="border-t border-slate-800 pt-4">
            <h3 className="text-sm font-semibold text-slate-400 mb-3">Daftar Jadwal Mengajar</h3>
            <div className="space-y-2 max-h-60 overflow-y-auto custom-scrollbar">
              {jadwalList.map((j) => (
                <div key={j.id} className="flex items-center justify-between p-3 bg-slate-800/60 rounded-xl text-sm">
                  <div>
                    <p className="font-semibold text-white">{j.mapel} — <span className="text-indigo-400">{j.kelas}</span></p>
                    <p className="text-xs text-slate-400">{j.hari}, {j.jam}</p>
                  </div>
                  <button
                    onClick={() => handleDelete('jadwal', j.id)}
                    className="p-1.5 bg-slate-700 hover:bg-red-600 text-slate-300 hover:text-white rounded-lg transition"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
