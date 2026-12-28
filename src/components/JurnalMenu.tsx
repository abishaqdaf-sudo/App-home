import React, { useEffect, useState } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, db } from '../lib/firebase';
import { JurnalAgenda, Mapel } from '../types';
import { Calendar, Plus, Trash2, FileText } from 'lucide-react';
import Swal from 'sweetalert2';

interface JurnalMenuProps {
  currentUser: any;
}

export const JurnalMenu: React.FC<JurnalMenuProps> = ({ currentUser }) => {
  const [jurnalList, setJurnalList] = useState<JurnalAgenda[]>([]);
  const [mapelList, setMapelList] = useState<Mapel[]>([]);
  const [loading, setLoading] = useState(true);

  const [tanggal, setTanggal] = useState(new Date().toISOString().split('T')[0]);
  const [jam, setJam] = useState('08:00 - 09:30');
  const [kelas, setKelas] = useState('Kelas 10');
  const [mapel, setMapel] = useState('');
  const [materi, setMateri] = useState('');
  const [status, setStatus] = useState('Selesai');
  const [absenSiswa, setAbsenSiswa] = useState('Hadir semua');
  const [ket, setKet] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [jurnalSnap, mapelSnap] = await Promise.all([
        getDocs(collection(db, 'jurnal_agenda')),
        getDocs(collection(db, 'mapel'))
      ]);
      setJurnalList(jurnalSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
      setMapelList(mapelSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
    } catch (err) {
      console.error('Error fetching jurnal:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapel || !materi) {
      Swal.fire('Peringatan', 'Mata pelajaran dan materi harus diisi.', 'warning');
      return;
    }

    try {
      await addDoc(collection(db, 'jurnal_agenda'), {
        tanggal,
        jam,
        kelas,
        mapel,
        materi,
        status,
        absenSiswa,
        ket,
        namaGuru: currentUser?.displayName || currentUser?.email || 'Guru'
      });
      setMateri('');
      setKet('');
      Swal.fire('Berhasil', 'Jurnal mengajar berhasil disimpan.', 'success');
      fetchData();
    } catch (err: any) {
      Swal.fire('Gagal', err.message, 'error');
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    const res = await Swal.fire({ title: 'Hapus jurnal?', icon: 'warning', showCancelButton: true });
    if (res.isConfirmed) {
      await deleteDoc(doc(db, 'jurnal_agenda', id));
      fetchData();
    }
  };

  return (
    <div className="p-8 space-y-8 bg-slate-950 min-h-screen text-white">
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Calendar className="w-7 h-7 text-indigo-400" /> Jurnal & Agenda Mengajar
        </h1>
        <p className="text-slate-400 text-sm mt-1">Catat agenda kegiatan pembelajaran harian guru di kelas.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <FileText className="w-5 h-5 text-indigo-400" /> Tambah Jurnal Harian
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
                  onChange={(e) => setKelas(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="Kelas 10">Kelas 10</option>
                  <option value="Kelas 11">Kelas 11</option>
                  <option value="Kelas 12">Kelas 12</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Jam Ke</label>
                <input
                  type="text"
                  value={jam}
                  onChange={(e) => setJam(e.target.value)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
                />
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
                <option value="">Pilih Mata Pelajaran</option>
                {mapelList.map(m => (
                  <option key={m.id} value={m.namaMapel}>{m.namaMapel}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Materi Pembelajaran</label>
              <textarea
                value={materi}
                onChange={(e) => setMateri(e.target.value)}
                placeholder="Tuliskan pokok materi / kompetensi..."
                rows={3}
                required
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Status Kehadiran / Keterangan</label>
              <input
                type="text"
                value={absenSiswa}
                onChange={(e) => setAbsenSiswa(e.target.value)}
                placeholder="Contoh: Hadir semua / 2 izin"
                className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 font-semibold py-2.5 px-4 rounded-xl transition shadow-lg shadow-indigo-600/30 text-sm flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" /> Simpan Jurnal
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <Calendar className="w-5 h-5 text-indigo-400" /> Riwayat Jurnal Mengajar
          </h2>
          <div className="space-y-3 max-h-[600px] overflow-y-auto custom-scrollbar">
            {loading ? (
              <p className="text-center py-8 text-slate-500">Memuat jurnal...</p>
            ) : jurnalList.length === 0 ? (
              <p className="text-center py-8 text-slate-500">Belum ada jurnal tercatat.</p>
            ) : (
              jurnalList.map((j) => (
                <div key={j.id} className="p-4 bg-slate-800/60 border border-slate-700/60 rounded-2xl flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        {j.kelas}
                      </span>
                      <span className="text-xs text-slate-400">{j.tanggal} • {j.jam}</span>
                    </div>
                    <h3 className="font-bold text-white text-base">{j.mapel}</h3>
                    <p className="text-sm text-slate-300"><strong className="text-indigo-300">Materi:</strong> {j.materi}</p>
                    <p className="text-xs text-slate-400">Absen: {j.absenSiswa} • Guru: {j.namaGuru}</p>
                  </div>
                  <button
                    onClick={() => handleDelete(j.id)}
                    className="p-2 bg-slate-700 hover:bg-red-600 text-slate-300 hover:text-white rounded-xl transition"
                    title="Hapus"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
