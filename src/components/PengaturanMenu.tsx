import React, { useEffect, useState } from 'react';
import { collection, getDocs, setDoc, doc, db } from '../lib/firebase';
import { PengaturanSekolah } from '../types';
import { Settings, Save } from 'lucide-react';
import Swal from 'sweetalert2';

export const PengaturanMenu: React.FC = () => {
  const [formData, setFormData] = useState<PengaturanSekolah>({
    Nama_Guru: 'Ahmad Syafiq, S.Pd.',
    NIP_Guru: '198501012010011001',
    Pemerintah: 'Pemerintah Provinsi DKI Jakarta',
    Nama_Sekolah: 'PKBM Digital Mandiri',
    Alamat_Sekolah: 'Jl. Pendidikan No. 45, Jakarta Selatan',
    Nama_Kepsek: 'Dr. H. Budi Santoso, M.Pd.',
    NIP_Kepsek: '197005121995031002',
    Tempat_Tanda_Tangan: 'Jakarta',
    Logo_Kiri: '',
    Logo_Kanan: ''
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchSetting() {
      try {
        const snap = await getDocs(collection(db, 'pengaturan'));
        if (!snap.empty) {
          const docData = snap.docs[0].data() as PengaturanSekolah;
          setFormData(docData);
        }
      } catch (err) {
        console.error('Error fetching pengaturan:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchSetting();
  }, []);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await setDoc(doc(db, 'pengaturan', 'profil_sekolah'), formData);
      Swal.fire('Berhasil', 'Pengaturan sekolah berhasil disimpan.', 'success');
    } catch (err: any) {
      Swal.fire('Gagal', err.message, 'error');
    }
  };

  return (
    <div className="p-8 space-y-8 bg-slate-950 min-h-screen text-white">
      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Settings className="w-7 h-7 text-indigo-400" /> Pengaturan Profil Sekolah & Guru
        </h1>
        <p className="text-slate-400 text-sm mt-1">Konfigurasi identitas lembaga, kepala sekolah, dan guru pengajar.</p>
      </div>

      <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-8 shadow-xl max-w-4xl">
        <form onSubmit={handleSave} className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Guru</label>
              <input
                type="text"
                value={formData.Nama_Guru}
                onChange={(e) => setFormData({ ...formData, Nama_Guru: e.target.value })}
                required
                className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">NIP Guru</label>
              <input
                type="text"
                value={formData.NIP_Guru}
                onChange={(e) => setFormData({ ...formData, NIP_Guru: e.target.value })}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Lembaga / Sekolah</label>
              <input
                type="text"
                value={formData.Nama_Sekolah}
                onChange={(e) => setFormData({ ...formData, Nama_Sekolah: e.target.value })}
                required
                className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Pemerintah / Wilayah</label>
              <input
                type="text"
                value={formData.Pemerintah}
                onChange={(e) => setFormData({ ...formData, Pemerintah: e.target.value })}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-semibold text-slate-300 mb-1">Alamat Sekolah</label>
              <input
                type="text"
                value={formData.Alamat_Sekolah}
                onChange={(e) => setFormData({ ...formData, Alamat_Sekolah: e.target.value })}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Nama Kepala Sekolah</label>
              <input
                type="text"
                value={formData.Nama_Kepsek}
                onChange={(e) => setFormData({ ...formData, Nama_Kepsek: e.target.value })}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">NIP Kepala Sekolah</label>
              <input
                type="text"
                value={formData.NIP_Kepsek}
                onChange={(e) => setFormData({ ...formData, NIP_Kepsek: e.target.value })}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-300 mb-1">Tempat Tanda Tangan</label>
              <input
                type="text"
                value={formData.Tempat_Tanda_Tangan}
                onChange={(e) => setFormData({ ...formData, Tempat_Tanda_Tangan: e.target.value })}
                className="w-full bg-slate-800 border border-slate-700 rounded-xl py-2.5 px-4 text-sm text-white focus:outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div className="flex justify-end pt-4">
            <button
              type="submit"
              className="flex items-center gap-2 bg-indigo-600 hover:bg-indigo-500 font-semibold px-6 py-3 rounded-xl transition shadow-lg shadow-indigo-600/30 text-sm"
            >
              <Save className="w-4 h-4" /> Simpan Pengaturan
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
