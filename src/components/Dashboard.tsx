import React, { useEffect, useState } from 'react';
import { collection, getDocs, db } from '../lib/firebase';
import { Users, BookOpen, Calendar, Award, Sparkles, CheckCircle2, ShieldAlert } from 'lucide-react';

interface DashboardProps {
  currentUser: any;
  userRole: string;
  setActiveTab: (tab: string) => void;
}

export const Dashboard: React.FC<DashboardProps> = ({ currentUser, userRole, setActiveTab }) => {
  const [stats, setStats] = useState({
    siswa: 0,
    mapel: 0,
    jurnal: 0,
    nilai: 0,
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetchStats() {
      try {
        const [siswaSnap, mapelSnap, jurnalSnap, nilaiSnap] = await Promise.all([
          getDocs(collection(db, 'data_siswa')),
          getDocs(collection(db, 'mapel')),
          getDocs(collection(db, 'jurnal_agenda')),
          getDocs(collection(db, 'data_nilai')),
        ]);

        setStats({
          siswa: siswaSnap.size,
          mapel: mapelSnap.size,
          jurnal: jurnalSnap.size,
          nilai: nilaiSnap.size,
        });
      } catch (err) {
        console.error('Error fetching dashboard stats:', err);
      } finally {
        setLoading(false);
      }
    }
    fetchStats();
  }, []);

  return (
    <div className="p-8 space-y-8 bg-slate-950 min-h-screen text-white">
      <div className="bg-gradient-to-r from-indigo-900/60 via-slate-900 to-slate-900 border border-slate-800 rounded-3xl p-8 relative overflow-hidden shadow-xl">
        <div className="absolute right-0 top-0 w-96 h-96 bg-indigo-500/10 rounded-full blur-3xl pointer-events-none"></div>
        <div className="relative z-10">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 text-xs font-semibold mb-4">
            <Sparkles className="w-3.5 h-3.5" /> Portal Administrasi Digital PKBM
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight text-white mb-2">
            Selamat Datang, {currentUser?.displayName || currentUser?.email || 'Guru'}!
          </h1>
          <p className="text-slate-300 max-w-2xl text-sm leading-relaxed">
            Kelola data siswa, absensi, jurnal mengajar, penilaian, dan manfaatkan Asisten AI Gemini untuk mendukung kegiatan belajar mengajar dengan lebih efisien.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div 
          onClick={() => setActiveTab('siswa')}
          className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 hover:border-indigo-500/50 transition cursor-pointer group shadow-lg"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-blue-500/20 text-blue-400 flex items-center justify-center group-hover:scale-110 transition">
              <Users className="w-6 h-6" />
            </div>
            <span className="text-xs text-blue-400 font-semibold bg-blue-500/10 px-2.5 py-1 rounded-lg">Master Data</span>
          </div>
          <h3 className="text-2xl font-bold text-white mb-1">{loading ? '...' : stats.siswa}</h3>
          <p className="text-slate-400 text-sm font-medium">Total Siswa Terdaftar</p>
        </div>

        <div 
          onClick={() => setActiveTab('jadwal')}
          className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 hover:border-indigo-500/50 transition cursor-pointer group shadow-lg"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-purple-500/20 text-purple-400 flex items-center justify-center group-hover:scale-110 transition">
              <BookOpen className="w-6 h-6" />
            </div>
            <span className="text-xs text-purple-400 font-semibold bg-purple-500/10 px-2.5 py-1 rounded-lg">Kurikulum</span>
          </div>
          <h3 className="text-2xl font-bold text-white mb-1">{loading ? '...' : stats.mapel}</h3>
          <p className="text-slate-400 text-sm font-medium">Mata Pelajaran</p>
        </div>

        <div 
          onClick={() => setActiveTab('jurnal')}
          className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 hover:border-indigo-500/50 transition cursor-pointer group shadow-lg"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-emerald-500/20 text-emerald-400 flex items-center justify-center group-hover:scale-110 transition">
              <Calendar className="w-6 h-6" />
            </div>
            <span className="text-xs text-emerald-400 font-semibold bg-emerald-500/10 px-2.5 py-1 rounded-lg">Aktivitas</span>
          </div>
          <h3 className="text-2xl font-bold text-white mb-1">{loading ? '...' : stats.jurnal}</h3>
          <p className="text-slate-400 text-sm font-medium">Jurnal Mengajar</p>
        </div>

        <div 
          onClick={() => setActiveTab('nilai')}
          className="bg-slate-900/80 border border-slate-800 rounded-2xl p-6 hover:border-indigo-500/50 transition cursor-pointer group shadow-lg"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 rounded-xl bg-amber-500/20 text-amber-400 flex items-center justify-center group-hover:scale-110 transition">
              <Award className="w-6 h-6" />
            </div>
            <span className="text-xs text-amber-400 font-semibold bg-amber-500/10 px-2.5 py-1 rounded-lg">Evaluasi</span>
          </div>
          <h3 className="text-2xl font-bold text-white mb-1">{loading ? '...' : stats.nilai}</h3>
          <p className="text-slate-400 text-sm font-medium">Rekap Nilai Siswa</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <div className="lg:col-span-2 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl">
          <h2 className="text-lg font-bold text-white mb-4 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-indigo-400" /> Fitur Unggulan Asisten AI & Administrasi
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div 
              onClick={() => setActiveTab('ai')}
              className="bg-slate-800/60 border border-slate-700/60 p-4 rounded-2xl hover:bg-slate-800 transition cursor-pointer"
            >
              <h3 className="font-semibold text-white mb-1 text-sm flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-indigo-400" /> Pembuatan RPP & Modul Ajar AI
              </h3>
              <p className="text-xs text-slate-400">Buat perangkat pembelajaran lengkap sesuai Kurikulum Merdeka secara instan.</p>
            </div>
            <div 
              onClick={() => setActiveTab('absensi')}
              className="bg-slate-800/60 border border-slate-700/60 p-4 rounded-2xl hover:bg-slate-800 transition cursor-pointer"
            >
              <h3 className="font-semibold text-white mb-1 text-sm flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-400" /> Log Absensi Harian
              </h3>
              <p className="text-xs text-slate-400">Pencatatan kehadiran siswa dengan rekapitulasi otomatis per bulan.</p>
            </div>
            <div 
              onClick={() => setActiveTab('bimbingan')}
              className="bg-slate-800/60 border border-slate-700/60 p-4 rounded-2xl hover:bg-slate-800 transition cursor-pointer"
            >
              <h3 className="font-semibold text-white mb-1 text-sm flex items-center gap-2">
                <Users className="w-4 h-4 text-blue-400" /> Catatan Bimbingan Wali
              </h3>
              <p className="text-xs text-slate-400">Pantau perkembangan akademik, kepribadian, dan tindak lanjut siswa.</p>
            </div>
            <div 
              onClick={() => setActiveTab('penerimaan')}
              className="bg-slate-800/60 border border-slate-700/60 p-4 rounded-2xl hover:bg-slate-800 transition cursor-pointer"
            >
              <h3 className="font-semibold text-white mb-1 text-sm flex items-center gap-2">
                <ShieldAlert className="w-4 h-4 text-amber-400" /> Penerimaan Akun Guru
              </h3>
              <p className="text-xs text-slate-400">Kelola akses akun dan otorisasi hak akses guru pengajar.</p>
            </div>
          </div>
        </div>

        <div className="bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col justify-between">
          <div>
            <h2 className="text-lg font-bold text-white mb-4">Status Sistem</h2>
            <div className="space-y-4 text-sm">
              <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-xl">
                <span className="text-slate-300">Firebase Firestore</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Terhubung
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-xl">
                <span className="text-slate-300">Google Gemini AI</span>
                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-500/20 text-emerald-300">
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-pulse"></span> Aktif (v2.5)
                </span>
              </div>
              <div className="flex items-center justify-between p-3 bg-slate-800/50 rounded-xl">
                <span className="text-slate-300">Peran Pengguna</span>
                <span className="font-semibold text-indigo-400">{userRole}</span>
              </div>
            </div>
          </div>
          <div className="mt-6 pt-4 border-t border-slate-800 text-center text-xs text-slate-500">
            Aplikasi Guru AI • PKBM Digital Platform
          </div>
        </div>
      </div>
    </div>
  );
};
