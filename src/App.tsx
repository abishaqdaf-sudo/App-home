import React, { useEffect, useState } from 'react';
import { auth, onAuthStateChanged, signOut, checkUserApproval, ADMIN_EMAIL } from './lib/firebase';
import { Login } from './components/Login';
import { Sidebar } from './components/Sidebar';
import { Dashboard } from './components/Dashboard';
import { SiswaMenu } from './components/SiswaMenu';
import { JadwalMenu } from './components/JadwalMenu';
import { JurnalMenu } from './components/JurnalMenu';
import { AbsensiMenu } from './components/AbsensiMenu';
import { NilaiMenu } from './components/NilaiMenu';
import { BimbinganMenu } from './components/BimbinganMenu';
import { AiAssistantMenu } from './components/AiAssistantMenu';
import { AktivasiAkunMenu } from './components/AktivasiAkunMenu';
import { PengaturanMenu } from './components/PengaturanMenu';
import { ShieldAlert, LogOut, RefreshCw, Menu } from 'lucide-react';

export default function App() {
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userRole, setUserRole] = useState('Guru');
  const [approvalStatus, setApprovalStatus] = useState('AKTIF');
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setLoading(true);
      if (user) {
        setCurrentUser(user);
        const emailLower = (user.email || '').toLowerCase();
        if (emailLower === ADMIN_EMAIL.toLowerCase()) {
          setApprovalStatus('AKTIF');
          setUserRole('Admin Utama');
        } else {
          try {
            const approval = await checkUserApproval(user);
            setApprovalStatus(approval.status);
            setUserRole(approval.role);
          } catch (err) {
            console.error('Error checking approval:', err);
            setApprovalStatus('MENUNGGU');
          }
        }
      } else {
        setCurrentUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const handleLogout = () => {
    signOut(auth);
  };

  const handleRefreshStatus = async () => {
    if (!currentUser) return;
    setLoading(true);
    const emailLower = (currentUser.email || '').toLowerCase();
    if (emailLower === ADMIN_EMAIL.toLowerCase()) {
      setApprovalStatus('AKTIF');
      setUserRole('Admin Utama');
    } else {
      const approval = await checkUserApproval(currentUser);
      setApprovalStatus(approval.status);
      setUserRole(approval.role);
    }
    setLoading(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center text-white">
        <div className="flex flex-col items-center gap-3">
          <div className="w-10 h-10 border-4 border-indigo-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="text-sm text-slate-400">Memuat Aplikasi Guru AI...</p>
        </div>
      </div>
    );
  }

  if (!currentUser) {
    return <Login onLoginSuccess={() => {}} />;
  }

  const isMainAdmin = (currentUser.email || '').toLowerCase() === ADMIN_EMAIL.toLowerCase();

  if (!isMainAdmin && approvalStatus !== 'AKTIF') {
    return (
      <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
        <div className="bg-slate-900 border border-slate-800 rounded-3xl p-8 max-w-md w-full text-center space-y-6 shadow-2xl text-white">
          <div className="w-16 h-16 bg-amber-500/20 text-amber-400 rounded-2xl flex items-center justify-center mx-auto border border-amber-500/30">
            <ShieldAlert className="w-8 h-8" />
          </div>
          <div>
            <h1 className="text-xl font-bold mb-2">
              {approvalStatus === 'NON AKTIF' ? 'Akun Dinonaktifkan' : 'Menunggu Persetujuan Admin'}
            </h1>
            <p className="text-slate-400 text-sm leading-relaxed">
              {approvalStatus === 'NON AKTIF' 
                ? 'Akun Anda saat ini dinonaktifkan oleh Administrator. Silakan hubungi Admin Utama untuk mengaktifkan kembali akses Anda.'
                : 'Akun Anda telah terdaftar dan sedang menunggu persetujuan dari Admin Utama (abishaqdaf@gmail.com). Silakan cek secara berkala.'}
            </p>
          </div>

          <div className="p-4 bg-slate-800/60 rounded-2xl text-xs text-slate-300">
            <p>Login sebagai: <strong className="text-white">{currentUser.email}</strong></p>
          </div>

          <div className="flex items-center gap-3">
            <button
              onClick={handleRefreshStatus}
              className="flex-1 flex items-center justify-center gap-2 bg-indigo-600 hover:bg-indigo-500 font-semibold py-2.5 px-4 rounded-xl transition text-sm shadow-lg shadow-indigo-600/30"
            >
              <RefreshCw className="w-4 h-4" /> Cek Status
            </button>
            <button
              onClick={handleLogout}
              className="flex-1 flex items-center justify-center gap-2 bg-slate-800 hover:bg-slate-700 text-slate-300 font-semibold py-2.5 px-4 rounded-xl transition text-sm"
            >
              <LogOut className="w-4 h-4" /> Keluar
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col md:flex-row min-h-screen bg-slate-950">
      {/* Mobile Header Bar with Hamburger Toggle Button */}
      <div className="md:hidden bg-slate-900 border-b border-slate-800 px-4 py-3 flex items-center justify-between text-white sticky top-0 z-40">
        <div className="flex items-center gap-3">
          <button
            onClick={() => setMobileOpen(true)}
            className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-indigo-400"
            title="Buka Menu Sidebar"
          >
            <Menu className="w-6 h-6" />
          </button>
          <div>
            <h1 className="font-bold text-sm">Aplikasi Guru AI</h1>
            <p className="text-[10px] text-indigo-400 font-medium">PKBM DARUL HIKAM</p>
          </div>
        </div>
        <div className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-indigo-500/20 text-indigo-300 border border-indigo-500/30">
          {userRole}
        </div>
      </div>

      <Sidebar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        currentUser={currentUser}
        userRole={userRole}
        onLogout={handleLogout}
        mobileOpen={mobileOpen}
        setMobileOpen={setMobileOpen}
      />
      <main className="flex-1 overflow-y-auto">
        {activeTab === 'dashboard' && <Dashboard currentUser={currentUser} userRole={userRole} setActiveTab={setActiveTab} />}
        {activeTab === 'siswa' && <SiswaMenu />}
        {activeTab === 'jadwal' && <JadwalMenu />}
        {activeTab === 'jurnal' && <JurnalMenu currentUser={currentUser} />}
        {activeTab === 'absensi' && <AbsensiMenu currentUser={currentUser} />}
        {activeTab === 'nilai' && <NilaiMenu currentUser={currentUser} />}
        {activeTab === 'bimbingan' && <BimbinganMenu currentUser={currentUser} />}
        {activeTab === 'ai' && <AiAssistantMenu />}
        {activeTab === 'penerimaan' && <AktivasiAkunMenu currentUser={currentUser} />}
        {activeTab === 'pengaturan' && <PengaturanMenu />}
      </main>
    </div>
  );
}
