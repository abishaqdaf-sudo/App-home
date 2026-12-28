import React, { useEffect, useState } from 'react';
import { collection, getDocs, addDoc, deleteDoc, doc, db } from '../lib/firebase';
import { BimbinganWali, Siswa } from '../types';
import { HeartHandshake, Plus, Trash2 } from 'lucide-react';
import Swal from 'sweetalert2';

interface BimbinganMenuProps {
  currentUser: any;
}

export const BimbinganMenu: React.FC<BimbinganMenuProps> = ({ currentUser }) => {
  const [bimbinganList, setBimbinganList] = useState<BimbinganWali[]>([]);
  const [siswaList, setSiswaList] = useState<Siswa[]>([]);
  const [loading, setLoading] = useState(true);

  const [tanggal, setTanggal] = useState(new Date().toISOString().split('T')[0]);
  const [namaSiswa, setNamaSiswa] = useState('');
  const [kelas, setKelas] = useState('Kelas 10');
  const [jenis, setJenis] = useState<'Akademik' | 'Kedisiplinan' | 'Pribadi' | 'Sosial'>('Akademik');
  const [kasus, setKasus] = useState('');
  const [tindakLanjut, setTindakLanjut] = useState('');

  const fetchData = async () => {
    try {
      setLoading(true);
      const [bimbinganSnap, siswaSnap] = await Promise.all([
        getDocs(collection(db, 'bimbingan_wali')),
        getDocs(collection(db, 'data_siswa'))
      ]);
      setBimbinganList(bimbinganSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
      setSiswaList(siswaSnap.docs.map(d => ({ id: d.id, ...(d.data() as any) })));
    } catch (err) {
      console.error('Error fetching bimbingan:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!namaSiswa || !kasus) {
      Swal.fire('Peringatan', 'Nama siswa dan catatan kasus harus diisi.', 'warning');
      return;
    }

    try {
      await addDoc(collection(db, 'bimbingan_wali'), {
        tanggal,
        namaSiswa,
        kelas,
        jenis,
        kasus,
        tindakLanjut,
        guruWali: currentUser?.displayName || currentUser?.email || 'Guru Wali'
      });
      setKasus('');
      setTindakLanjut('');
      Swal.fire('Berhasil', 'Catatan bimbingan berhasil disimpan.', 'success');
      fetchData();
    } catch (err: any) {
      Swal.fire('Gagal', err.message, 'error');
    }
  };

  const handleDelete = async (id?: string) => {
    if (!id) return;
    const res = await Swal.fire({ title: 'Hapus catatan?', icon: 'warning', showCancelButton: true });
    if (res.isConfirmed) {
      await deleteDoc(doc(db, 'bimbingan_wali', id));
      fetchData();
    }
  };

  const filteredSiswa = siswaList.filter(s => s.kelas === kelas);

  return (
    <div className="p-8 space-y-8 bg-slate-950 min-h-screen text-white">
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <HeartHandshake className="w-7 h-7 text-indigo-400" /> Catatan Bimbingan Wali Kelas
        </h1>
        <p className="text-slate-400 text-sm mt-1">Pantau perkembangan dan bimbingan khusus peserta didik.</p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-indigo-400" /> Tambah Catatan Bimbingan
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
                    setNamaSiswa('');
                  }}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="Kelas 10">Kelas 10</option>
                  <option value="Kelas 11">Kelas 11</option>
                  <option value="Kelas 12">Kelas 12</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Jenis Bimbingan</label>
                <select
                  value={jenis}
                  onChange={(e) => setJenis(e.target.value as any)}
                  className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
                >
                  <option value="Akademik">Akademik</option>
                  <option value="Kedisiplinan">Kedisiplinan</option>
                  <option value="Pribadi">Pribadi</option>
                  <option value="Sosial">Sosial</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Siswa</label>
              <select
                value={namaSiswa}
                onChange={(e) => setNamaSiswa(e.target.value)}
                required
                className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              >
                <option value="">Pilih Siswa</option>
                {filteredSiswa.map(s => (
                  <option key={s.id} value={s.nama}>{s.nama} ({s.NISN})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Catatan / Kasus / Permasalahan</label>
              <textarea
                value={kasus}
                onChange={(e) => setKasus(e.target.value)}
                rows={3}
                placeholder="Uraikan permasalahan..."
                required
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Tindak Lanjut</label>
              <textarea
                value={tindakLanjut}
                onChange={(e) => setTindakLanjut(e.target.value)}
                rows={2}
                placeholder="Solusi / penanganan..."
                className="w-full bg-slate-800 border border-slate-700 rounded-xl p-3 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <button
              type="submit"
              className="w-full bg-indigo-600 hover:bg-indigo-500 font-semibold py-2.5 px-4 rounded-xl transition shadow-lg shadow-indigo-600/30 text-sm flex items-center justify-center gap-2"
            >
              <Plus className="w-4 h-4" /> Simpan Catatan
            </button>
          </form>
        </div>

        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl space-y-4">
          <h2 className="text-lg font-bold flex items-center gap-2">
            <HeartHandshake className="w-5 h-5 text-indigo-400" /> Riwayat Catatan Bimbingan
          </h2>
          <div className="space-y-3 max-h-[600px] overflow-y-auto custom-scrollbar">
            {loading ? (
              <p className="text-center py-8 text-slate-500">Memuat catatan...</p>
            ) : bimbinganList.length === 0 ? (
              <p className="text-center py-8 text-slate-500">Belum ada catatan bimbingan.</p>
            ) : (
              bimbinganList.map((b) => (
                <div key={b.id} className="p-4 bg-slate-800/60 border border-slate-700/60 rounded-2xl flex items-start justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2">
                      <span className="px-2.5 py-0.5 rounded-full text-xs font-semibold bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
                        {b.kelas}
                      </span>
                      <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-purple-500/20 text-purple-300">
                        {b.jenis}
                      </span>
                      <span className="text-xs text-slate-400">{b.tanggal}</span>
                    </div>
                    <h3 className="font-bold text-white text-base">{b.namaSiswa}</h3>
                    <p className="text-sm text-slate-300"><strong className="text-indigo-300">Kasus:</strong> {b.kasus}</p>
                    {b.tindakLanjut && (
                      <p className="text-sm text-slate-300"><strong className="text-emerald-300">Tindak Lanjut:</strong> {b.tindakLanjut}</p>
                    )}
                    <p className="text-xs text-slate-400 pt-1">Guru Wali: {b.guruWali}</p>
                  </div>
                  <button
                    onClick={() => handleDelete(b.id)}
                    className="p-2 bg-slate-700 hover:bg-red-600 text-slate-300 hover:text-white rounded-xl transition"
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
