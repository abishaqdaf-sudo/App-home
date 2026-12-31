import {useEffect,useMemo,useState} from 'react';
import {onAuthStateChanged,signInWithPopup,signOut,User} from 'firebase/auth';
import {collection,doc,onSnapshot,setDoc,addDoc,query,where,orderBy,serverTimestamp} from 'firebase/firestore';
import {auth,db,googleProvider} from './firebase';
import {CalendarDays,CheckCircle2,Clock3,GraduationCap,LogOut,ShieldCheck,UserRound,BookOpen,HeartHandshake,CalendarCheck2,AlertCircle, Sparkles} from 'lucide-react';

type Attendance={id:string;nisn:string;namaSiswa:string;kelas:string;tanggal:string;status:string;mapel?:string;namaGuru?:string};

function statusClass(status:string){
  const s=(status||'').toLowerCase();
  if(s==='hadir') return 'hadir';
  if(s==='izin') return 'izin';
  if(s==='sakit') return 'sakit';
  if(s==='alpa') return 'alpa';
  return 'other';
}
function prettyDate(value:string){
  if(!value) return 'Tanggal tidak tersedia';
  const d=new Date(value+'T00:00:00');
  if(Number.isNaN(d.getTime())) return value;
  return new Intl.DateTimeFormat('id-ID',{weekday:'long',day:'numeric',month:'long',year:'numeric'}).format(d);
}
export default function App(){
 const [user,setUser]=useState<User|null>(null),[loading,setLoading]=useState(true),[nisn,setNisn]=useState(''),[childName,setChildName]=useState(''),[requestStatus,setRequestStatus]=useState<string>(''),[attendance,setAttendance]=useState<Attendance[]>([]),[notice,setNotice]=useState(''),[editOpen,setEditOpen]=useState(false),[savingEdit,setSavingEdit]=useState(false),[editNisn,setEditNisn]=useState(''),[editChildName,setEditChildName]=useState(''),[linkedNisns,setLinkedNisns]=useState<string[]>([]);
 useEffect(()=>onAuthStateChanged(auth,u=>{setUser(u);setLoading(false);}),[]);
 useEffect(()=>{if(!user)return;return onSnapshot(doc(db,'user_approvals',user.uid),s=>{if(s.exists()){const d=s.data();setRequestStatus(String(d.status||'MENUNGGU'));const r=String(d.reason||'');const m=r.match(/NISN=([^|]+)/);const n=r.match(/Nama anak=([^|]+)/);if(m)setNisn(m[1].trim());if(n)setChildName(n[1].trim());}else setRequestStatus('BELUM_MENGAJUKAN');},e=>setNotice('Tidak dapat membaca status pengajuan: '+e.message));},[user]);
 // NISN resmi untuk query absensi dibaca dari dokumen penghubung yang dibuat Admin,
 // bukan dari teks alasan pengajuan. Ini harus sama dengan filter yang diizinkan Rules.
 useEffect(()=>{
   if(!user||requestStatus!=='AKTIF')return;
   return onSnapshot(doc(db,'wali_links',user.uid),snap=>{
     if(!snap.exists()){setLinkedNisns([]);setAttendance([]);setNotice('Akun sudah aktif, tetapi penghubung wali-anak belum dibuat Admin. Minta Admin membuat wali_links dengan ID UID akun wali dan field nisnList.');return;}
     const raw=snap.data().nisnList;
     const values=Array.isArray(raw)?raw.map((v:any)=>String(v).trim()).filter(Boolean):[];
     setLinkedNisns(values);
     if(values.length===0){setAttendance([]);setNotice('Dokumen wali_links ditemukan, tetapi nisnList masih kosong atau bukan Array. Admin perlu mengisi NISN anak yang sudah diverifikasi.');}
     else setNotice('');
   },e=>setNotice('Tidak dapat membaca penghubung wali-anak: '+e.code+' — '+e.message));
 },[user,requestStatus]);
 useEffect(()=>{
   if(!user||requestStatus!=='AKTIF'||linkedNisns.length===0)return;
   const q=query(collection(db,'wali_absensi'),where('nisn','in',linkedNisns.slice(0,30)),orderBy('tanggal','desc'));
   return onSnapshot(q,s=>{setAttendance(s.docs.map(d=>({id:d.id,...d.data()} as Attendance)));setNotice('');},e=>setNotice('Query absensi ditolak: '+e.code+' — '+e.message+' Pastikan Rules mengizinkan nisn yang ada di wali_links/'+user.uid+'/nisnList.'));
 },[user,requestStatus,linkedNisns]);
 async function apply(e:React.FormEvent){e.preventDefault();if(!user||!nisn.trim()||!childName.trim())return;setNotice('');try{await setDoc(doc(db,'user_approvals',user.uid),{id:user.uid,email:user.email||'',name:user.displayName||'',photoURL:user.photoURL||'',role:'WALI',reason:`Pengajuan wali santri | NISN=${nisn.trim()} | Nama anak=${childName.trim()}`,status:'MENUNGGU',requestedAt:Date.now()},{merge:false});setRequestStatus('MENUNGGU');setNotice('Pengajuan berhasil dikirim. Tunggu persetujuan Admin PKBM.');}catch(e:any){setNotice('Pengajuan gagal: '+(e?.message||'Periksa aturan Firestore.'));}}
 async function submitChildEdit(e:React.FormEvent){
   e.preventDefault(); if(!user||!editNisn.trim()||!editChildName.trim())return;
   setSavingEdit(true);setNotice('');
   try{
     await addDoc(collection(db,'wali_edit_requests'),{waliUid:user.uid,waliEmail:user.email||'',waliName:user.displayName||'',oldNisn:nisn,newNisn:editNisn.trim(),childName:editChildName.trim(),status:'MENUNGGU',requestedAt:serverTimestamp()});
     setEditOpen(false);setNotice('Perubahan data berhasil diajukan. Admin perlu memverifikasi NISN dan memperbarui hubungan wali-anak sebelum absensi tampil.');
   }catch(e:any){setNotice('Pengajuan perubahan gagal: '+(e?.message||'Periksa Rules wali_edit_requests.'));}
   finally{setSavingEdit(false);}
 }

 const now=new Date();
 const currentMonthKey=`${now.getFullYear()}-${String(now.getMonth()+1).padStart(2,'0')}`;
 const monthAttendance=useMemo(()=>attendance.filter(a=>String(a.tanggal||'').startsWith(currentMonthKey)),[attendance,currentMonthKey]);
 const stats=useMemo(()=>({
   hadir:monthAttendance.filter(a=>a.status?.toLowerCase()==='hadir').length,
   izin:monthAttendance.filter(a=>a.status?.toLowerCase()==='izin').length,
   sakit:monthAttendance.filter(a=>a.status?.toLowerCase()==='sakit').length,
   alpa:monthAttendance.filter(a=>a.status?.toLowerCase()==='alpa').length
 }),[monthAttendance]);
 const monthLabel=new Intl.DateTimeFormat('id-ID',{month:'long',year:'numeric'}).format(now);
 if(loading)return <main className="center"><div className="loading-mark"><GraduationCap/><span>Menyiapkan portal wali…</span></div></main>;
 if(!user)return <main className="login"><div className="login-glow glow-one"/><div className="login-glow glow-two"/><section className="hero"><div className="brand brand-light"><div className="brand-icon"><GraduationCap/></div><span><b>DARUL HIKAM</b><small>PORTAL WALI SANTRI</small></span></div><div className="hero-copy"><span className="eyebrow"><Sparkles size={14}/> LAYANAN INFORMASI WALI</span><h1>Kehadiran buah hati,<br/><em>dalam genggaman.</em></h1><p>Pantau perjalanan belajar dan kehadiran putra-putri Anda dengan mudah, aman, dan nyaman.</p></div><button className="google" onClick={()=>signInWithPopup(auth,googleProvider)}><span className="google-g">G</span> Masuk dengan Google</button><small className="login-note">Gunakan akun Gmail yang terdaftar sebagai wali santri.</small><div className="hero-bottom"><ShieldCheck size={15}/> Akses pribadi dan terlindungi</div></section><div className="login-caption">PONDOK PESANTREN DARUL HIKAM <span>•</span> KEBUMEN</div></main>;
 return <main className="shell">
  <header className="topbar"><div className="brand"><div className="brand-icon"><GraduationCap/></div><span><b>PORTAL WALI SANTRI</b><small>DARUL HIKAM · KEBUMEN</small></span></div><button className="logout" onClick={()=>signOut(auth)}><LogOut size={16}/><span>Keluar</span></button></header>
  <section className="welcome"><div className="welcome-pattern"/><div className="welcome-content"><div className="welcome-kicker"><span className="welcome-dot"/> PORTAL INFORMASI WALI</div><p>Assalamu’alaikum,</p><h1>{user.displayName||user.email}</h1><span className="welcome-sub">Semoga hari Anda dipenuhi keberkahan.</span></div><div className="welcome-art"><div className="art-ring"><HeartHandshake/></div></div></section>
  {notice&&<div className="notice"><AlertCircle size={18}/><span>{notice}</span></div>}
  {requestStatus==='BELUM_MENGAJUKAN'||requestStatus==='DITOLAK'?<section className="panel application-panel"><div className="section-heading"><div className="heading-icon"><ShieldCheck/></div><div><span className="section-kicker">AKSES WALI SANTRI</span><h2>Pengajuan akses</h2></div></div><p>Lengkapi data putra-putri Anda. Admin PKBM akan memeriksa dan menyetujui pengajuan sebelum data kehadiran dapat dilihat.</p><form onSubmit={apply}><label>NISN anak</label><input value={nisn} onChange={e=>setNisn(e.target.value)} inputMode="numeric" placeholder="Masukkan NISN anak" required/><label>Nama lengkap anak</label><input value={childName} onChange={e=>setChildName(e.target.value)} placeholder="Sesuai data sekolah" required/><button className="primary">Kirim pengajuan <span>→</span></button></form></section>:requestStatus!=='AKTIF'?<section className="panel pending"><div className="pending-icon"><Clock3/></div><span className="section-kicker">PROSES VERIFIKASI</span><h2>Pengajuan sedang diperiksa</h2><p>Akun Anda sedang menunggu persetujuan Admin PKBM Darul Hikam. Setelah disetujui, informasi kehadiran anak akan tampil di halaman ini.</p><div className="pending-status"><span className="pulse-dot"/> Status pengajuan: <b>{requestStatus}</b></div></section>:<>
  <section className="student-strip"><div className="student-avatar"><UserRound/></div><div className="student-info"><span className="section-kicker">DATA SANTRI TERHUBUNG</span><h2>{attendance[0]?.namaSiswa||childName||'Santri Darul Hikam'}</h2><p>NISN {nisn}{attendance[0]?.kelas?' · '+attendance[0].kelas:''}</p></div><div className="student-actions"><div className="approved"><CheckCircle2 size={16}/><span>Terverifikasi</span></div><button className="edit-child-btn" onClick={()=>{setEditNisn(linkedNisns[0]||nisn);setEditChildName(childName);setEditOpen(v=>!v)}}>{editOpen?'Tutup':'Edit data'}</button></div></section>
  {editOpen&&<section className="panel edit-panel"><div className="section-heading"><div className="heading-icon"><UserRound/></div><div><span className="section-kicker">PEMBARUAN DATA SANTRI</span><h2>Edit NISN dan nama anak</h2></div></div><p>Ajukan koreksi jika NISN atau nama belum sesuai. Perubahan tidak langsung mengubah data absensi; Admin akan memeriksa dan memperbarui tautan wali-anak.</p><form onSubmit={submitChildEdit}><label>Nomor NISN</label><input value={editNisn} onChange={e=>setEditNisn(e.target.value)} inputMode="numeric" required/><label>Nama lengkap murid</label><input value={editChildName} onChange={e=>setEditChildName(e.target.value)} required/><button className="primary" disabled={savingEdit}>{savingEdit?'Mengirim…':'Kirim perubahan untuk diverifikasi'} <span>→</span></button></form></section>}
  <div className="section-title-row"><div><span className="section-kicker">RINGKASAN KEHADIRAN</span><h2>Rekap kehadiran</h2></div><span className="month-pill"><CalendarDays size={14}/>{monthLabel}</span></div>
  <section className="stats-grid">
   <div className="stat-card stat-hadir"><div className="stat-top"><span>Hadir</span><span className="stat-icon"><CheckCircle2/></span></div><strong>{stats.hadir}</strong><small>Catatan kehadiran</small></div>
   <div className="stat-card stat-izin"><div className="stat-top"><span>Izin</span><span className="stat-icon"><CalendarCheck2/></span></div><strong>{stats.izin}</strong><small>Izin tercatat</small></div>
   <div className="stat-card stat-sakit"><div className="stat-top"><span>Sakit</span><span className="stat-icon"><HeartHandshake/></span></div><strong>{stats.sakit}</strong><small>Sakit tercatat</small></div>
   <div className="stat-card stat-alpa"><div className="stat-top"><span>Alpa</span><span className="stat-icon"><AlertCircle/></span></div><strong>{stats.alpa}</strong><small>Tanpa keterangan</small></div>
  </section>
  <section className="panel history-panel"><div className="section-title-row history-heading"><div><span className="section-kicker">CATATAN GURU</span><h2>Riwayat kehadiran</h2></div><span className="record-count">{attendance.length} catatan</span></div><p className="history-desc">Riwayat kehadiran putra-putri Anda yang tercatat oleh guru.</p>{attendance.length===0?<div className="empty"><div className="empty-icon"><BookOpen/></div><b>Belum ada catatan kehadiran</b><p>Data akan muncul setelah guru mencatat kehadiran santri.</p></div>:<div className="attendance-list">{attendance.map(a=><div className="attendance-item" key={a.id}><div className="date-badge"><CalendarDays size={17}/></div><div className="attendance-detail"><b>{prettyDate(a.tanggal)}</b><small>{a.namaSiswa} {a.mapel?' · '+a.mapel:''}{a.namaGuru?' · '+a.namaGuru:''}</small></div><span className={'status '+statusClass(a.status)}>{a.status}</span></div>)}</div>}</section>
  </>}
  <footer><div className="footer-mark"><GraduationCap size={17}/></div><span><b>DARUL HIKAM</b><small>Akses pribadi wali santri · Informasi kehadiran terpercaya</small></span></footer>
 </main>;
}
