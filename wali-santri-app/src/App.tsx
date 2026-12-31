import { FormEvent, useEffect, useMemo, useState } from 'react';
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup, onAuthStateChanged, signOut, User } from 'firebase/auth';
import { getFirestore, doc, getDoc, setDoc, onSnapshot, collection, query, where } from 'firebase/firestore';
import { BookOpen, CalendarDays, CheckCircle2, Clock3, LogOut, RefreshCw, ShieldCheck, UserRound, XCircle, HeartPulse } from 'lucide-react';
import config from '../firebase-applet-config.json';

const app = initializeApp(config);
const auth = getAuth(app);
const db = getFirestore(app, config.firestoreDatabaseId || '(default)');
const ADMIN_EMAIL = 'abishaqdaf@gmail.com';
type Approval = { status: string; role?: string; nisn?: string; name?: string; email?: string };
type Attendance = { id: string; nisn: string; namaSiswa?: string; kelas?: string; tanggal?: string; waktu?: string; mapel?: string; status?: string; namaGuru?: string };

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [approval, setApproval] = useState<Approval | null>(null);
  const [nisn, setNisn] = useState('');
  const [attendance, setAttendance] = useState<Attendance[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => onAuthStateChanged(auth, u => { setUser(u); setReady(true); setApproval(null); setAttendance([]); }), []);

  useEffect(() => {
    if (!user) return;
    const ref = doc(db, 'user_approvals', user.uid);
    return onSnapshot(ref, snap => {
      if (snap.exists()) {
        const data = snap.data() as Approval;
        setApproval(data);
        if (data.nisn) setNisn(data.nisn);
      } else setApproval(null);
    }, e => setError(e.message));
  }, [user]);

  useEffect(() => {
    if (!user || !approval || approval.status !== 'AKTIF' || approval.role !== 'Wali Santri' || !approval.nisn) return;
    let linkUnsub: (() => void) | undefined;
    let attendanceUnsub: (() => void) | undefined;
    const linkRef = doc(db, 'wali_links', `${user.uid}_${approval.nisn}`);
    linkUnsub = onSnapshot(linkRef, linkSnap => {
      if (!linkSnap.exists() || linkSnap.data().status !== 'AKTIF') { setAttendance([]); return; }
      const q = query(collection(db, 'wali_absensi'), where('nisn', '==', approval.nisn));
      attendanceUnsub?.();
      attendanceUnsub = onSnapshot(q, snap => {
        const rows = snap.docs.map(d => ({ id: d.id, ...d.data() } as Attendance));
        rows.sort((a,b) => String(b.tanggal || b.waktu || '').localeCompare(String(a.tanggal || a.waktu || '')));
        setAttendance(rows);
        setError('');
      }, e => setError(`Gagal memuat absensi: ${e.message}`));
    }, e => setError(`Gagal memeriksa persetujuan wali: ${e.message}`));
    return () => { linkUnsub?.(); attendanceUnsub?.(); };
  }, [user, approval?.status, approval?.role, approval?.nisn]);

  const summary = useMemo(() => ({
    hadir: attendance.filter(x => x.status === 'Hadir').length,
    izin: attendance.filter(x => x.status === 'Izin').length,
    sakit: attendance.filter(x => x.status === 'Sakit').length,
    alpa: attendance.filter(x => x.status === 'Alpa').length,
  }), [attendance]);

  const login = async () => {
    setBusy(true); setError('');
    try { await signInWithPopup(auth, new GoogleAuthProvider()); }
    catch (e: any) { setError(e?.message || 'Login Google gagal.'); }
    finally { setBusy(false); }
  };

  const submitRequest = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const clean = nisn.trim();
    if (!/^\d{8,20}$/.test(clean)) { setError('Masukkan NISN berupa 8–20 digit angka.'); return; }
    setBusy(true); setError('');
    try {
      const ref = doc(db, 'user_approvals', user.uid);
      const snap = await getDoc(ref);
      if (snap.exists() && snap.data().status === 'AKTIF') throw new Error('Akun ini sudah aktif. Hubungi admin jika NISN perlu diperbaiki.');
      await setDoc(ref, {
        id: user.uid, email: (user.email || '').toLowerCase(), name: user.displayName || user.email || 'Wali Santri',
        photoURL: user.photoURL || '', role: 'Wali Santri', reason: 'Permohonan akses laporan absensi anak',
        nisn: clean, status: 'MENUNGGU', requestedAt: Date.now()
      }, { merge: true });
    } catch (e: any) { setError(e?.message || 'Pengajuan tidak berhasil dikirim.'); }
    finally { setBusy(false); }
  };

  if (!ready) return <main className="center">Memeriksa sesi akun...</main>;
  return <div className="app-shell">
    <header className="topbar"><div className="brand"><div className="brand-mark"><BookOpen size={24}/></div><div><b>WALI SANTRI</b><small>DARUL HIKAM · INFORMASI KEHADIRAN</small></div></div>{user && <button className="logout" onClick={() => signOut(auth)}><LogOut size={16}/> Keluar</button>}</header>
    <main className="content">
      {!user ? <section className="hero card"><div className="hero-icon"><ShieldCheck size={32}/></div><p className="eyebrow">PORTAL ORANG TUA / WALI</p><h1>Pantau kehadiran<br/>santri dengan mudah.</h1><p className="muted">Masuk menggunakan akun Google, lalu ajukan hubungan wali dengan memasukkan NISN anak. Akses diberikan setelah diverifikasi Admin Darul Hikam.</p><button className="primary wide" disabled={busy} onClick={login}>{busy ? 'Menghubungkan...' : 'Masuk dengan Google'}</button></section> : <>
        <section className="welcome"><div className="avatar">{user.photoURL ? <img src={user.photoURL}/> : <UserRound/>}</div><div><p className="eyebrow">SELAMAT DATANG</p><h1>{user.displayName || 'Wali Santri'}</h1><p className="muted">{user.email}</p></div></section>
        {(!approval || approval.role !== 'Wali Santri') && <section className="card request"><h2>Ajukan akses wali santri</h2><p className="muted">Masukkan NISN anak. Admin <b>{ADMIN_EMAIL}</b> akan memeriksa data dan menyetujui permohonan.</p><form onSubmit={submitRequest}><label>NISN anak</label><input inputMode="numeric" value={nisn} onChange={e => setNisn(e.target.value.replace(/\D/g,''))} placeholder="Masukkan NISN" maxLength={20}/><button className="primary" disabled={busy}>{busy ? 'Mengirim...' : 'Kirim permohonan'}</button></form></section>}
        {approval?.role === 'Wali Santri' && approval.status === 'MENUNGGU' && <section className="card pending"><Clock3/><div><h2>Menunggu persetujuan admin</h2><p>Permohonan untuk NISN <b>{approval.nisn || '-'}</b> sudah tercatat. Setelah diverifikasi Admin PKBM, laporan kehadiran akan tampil di sini.</p></div></section>}
        {approval?.role === 'Wali Santri' && approval.status === 'NON AKTIF' && <section className="card pending"><XCircle/><div><h2>Akses belum aktif</h2><p>Silakan hubungi Admin Darul Hikam untuk informasi lebih lanjut.</p></div></section>}
        {approval?.role === 'Wali Santri' && approval.status === 'AKTIF' && <>
          <section className="card student"><div className="student-icon"><UserRound/></div><div><p className="eyebrow">SANTRI TERHUBUNG</p><h2>{attendance[0]?.namaSiswa || 'Data absensi anak'}</h2><p className="muted">NISN: {approval.nisn} {attendance[0]?.kelas ? ` · Kelas ${attendance[0].kelas}` : ''}</p></div><span className="active-tag"><CheckCircle2 size={14}/> Disetujui</span></section>
          <div className="stats"><div><CheckCircle2/><b>{summary.hadir}</b><small>Hadir</small></div><div><CalendarDays/><b>{summary.izin}</b><small>Izin</small></div><div><HeartPulse/><b>{summary.sakit}</b><small>Sakit</small></div><div><XCircle/><b>{summary.alpa}</b><small>Alpa</small></div></div>
          <section className="card history"><div className="section-head"><div><p className="eyebrow">PEMANTAUAN</p><h2>Riwayat kehadiran</h2></div><span>{attendance.length} catatan</span></div>
            {attendance.length === 0 ? <div className="empty"><CalendarDays size={30}/><b>Belum ada catatan absensi</b><p>Data akan muncul setelah guru melakukan pencatatan kehadiran.</p></div> : <div className="records">{attendance.map(row => <article className="record" key={row.id}><div className="date"><b>{(row.tanggal || row.waktu || '-').slice(8,10)}</b><small>{(row.tanggal || row.waktu || '').slice(5,7)}/{(row.tanggal || row.waktu || '').slice(0,4)}</small></div><div className="record-main"><b>{row.mapel || 'Absensi'}</b><small>{row.kelas || '-'} · {row.namaGuru || 'Guru'}</small></div><span className={`status ${String(row.status || '').toLowerCase()}`}>{row.status || '-'}</span></article>)}</div>}
          </section>
        </>}
      </>}
      {error && <div className="error">{error}</div>}
      <p className="footnote">Data pribadi hanya dapat dilihat oleh akun wali yang telah disetujui admin.</p>
    </main>
  </div>;
}
