import {useEffect,useMemo,useState} from 'react';
import {onAuthStateChanged,signInWithPopup,signOut,User} from 'firebase/auth';
import {collection,doc,onSnapshot,setDoc,addDoc,query,where,serverTimestamp,writeBatch,getDoc,arrayUnion} from 'firebase/firestore';
import {auth,db,googleProvider} from './firebase';
import {CalendarDays,CheckCircle2,Clock3,GraduationCap,LogOut,ShieldCheck,UserRound,BookOpen,HeartHandshake,CalendarCheck2,AlertCircle, Sparkles} from 'lucide-react';

type Attendance={id:string;nisn:string;namaSiswa:string;kelas:string;tanggal:string;status:string;mapel?:string;namaGuru?:string};
type EditRequest={id:string;waliUid:string;waliEmail:string;oldNisn:string;newNisn:string;childName:string};
const normNisn=(v:unknown)=>{const s=String(v??'').replace(/\s/g,'');return /^\d{1,9}$/.test(s)?s.padStart(10,'0'):s;};
const localDate=()=>new Date().toLocaleDateString('en-CA');
type WaliRequest={id:string;email:string;name:string;reason:string;status:string;nisn:string;childName:string};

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
 const [user,setUser]=useState<User|null>(null),[loading,setLoading]=useState(true),[nisn,setNisn]=useState(''),[childName,setChildName]=useState(''),[requestStatus,setRequestStatus]=useState<string>(''),[attendance,setAttendance]=useState<Attendance[]>([]),[notice,setNotice]=useState(''),[editOpen,setEditOpen]=useState(false),[savingEdit,setSavingEdit]=useState(false),[editNisn,setEditNisn]=useState(''),[editChildName,setEditChildName]=useState(''),[linkedNisns,setLinkedNisns]=useState<string[]>([]),[adminRequests,setAdminRequests]=useState<WaliRequest[]>([]),[activeUnlinked,setActiveUnlinked]=useState<WaliRequest[]>([]),[adminBusy,setAdminBusy]=useState<string>('');
 const [month,setMonth]=useState(localDate().slice(0,7)),[child,setChild]=useState(''),[editRequests,setEditRequests]=useState<EditRequest[]>([]);
 // Bersihkan data saat ganti akun agar data wali sebelumnya tidak terlihat.
 useEffect(()=>onAuthStateChanged(auth,u=>{setUser(u);setLoading(false);setNisn('');setChildName('');setRequestStatus('');setLinkedNisns([]);setAttendance([]);setChild('');setNotice('');}),[]);
 const isAdminUser=!!user&&user.email?.toLowerCase()==='abishaqdaf@gmail.com'&&user.emailVerified;
 useEffect(()=>{if(!isAdminUser)return;const q=query(collection(db,'user_approvals'),where('status','==','MENUNGGU'));return onSnapshot(q,s=>{setAdminRequests(s.docs.map(x=>{const d=x.data();const reason=String(d.reason||'');const m=reason.match(/NISN=([^|]+)/);const n=reason.match(/Nama anak=([^|]+)/);return {id:x.id,email:String(d.email||''),name:String(d.name||''),reason,status:String(d.status||''),nisn:m?.[1]?.trim()||'',childName:n?.[1]?.trim()||''};}));},e=>setNotice('Gagal memuat permintaan wali: '+e.code+' — '+e.message));},[isAdminUser]);
 useEffect(()=>{if(!isAdminUser)return;const q=query(collection(db,'user_approvals'),where('status','==','AKTIF'));return onSnapshot(q,async s=>{const rows=await Promise.all(s.docs.map(async x=>{const d=x.data();const reason=String(d.reason||'');const m=reason.match(/NISN=([^|]+)/);const n=reason.match(/Nama anak=([^|]+)/);const item:WaliRequest={id:x.id,email:String(d.email||''),name:String(d.name||''),reason,status:String(d.status||''),nisn:m?.[1]?.trim()||'',childName:n?.[1]?.trim()||''};const link=await getDoc(doc(db,'wali_links',x.id));const list=link.exists()&&Array.isArray(link.data().nisnList)?link.data().nisnList.map((v:any)=>String(v).trim()):[];return d.role!=='WALI'||list.length?null:item;}));setActiveUnlinked(rows.filter((x):x is WaliRequest=>!!x));},e=>setNotice('Gagal memeriksa tautan wali aktif: '+e.code+' — '+e.message));},[isAdminUser]);
 async function linkExistingWali(item:WaliRequest){if(!item.nisn)return;setAdminBusy(item.id);setNotice('');try{await setDoc(doc(db,'wali_links',item.id),{nisnList:arrayUnion(normNisn(item.nisn)),updatedAt:serverTimestamp(),updatedBy:user?.email||'abishaqdaf@gmail.com'},{merge:true});setNotice('Penghubung wali-anak berhasil dibuat untuk '+item.email+'.');}catch(e:any){setNotice('Gagal membuat penghubung: '+(e?.code||'')+' — '+(e?.message||'Periksa Rules wali_links.'));}finally{setAdminBusy('');}}
 async function approveWaliRequest(item:WaliRequest){if(!item.nisn){setNotice('Pengajuan '+item.email+' belum memiliki NISN yang dapat dibaca. Minta wali mengajukan ulang.');return;}setAdminBusy(item.id);setNotice('');try{const batch=writeBatch(db);batch.update(doc(db,'user_approvals',item.id),{status:'AKTIF',approvedAt:serverTimestamp(),approvedBy:user?.email||'abishaqdaf@gmail.com'});batch.set(doc(db,'wali_links',item.id),{nisnList:arrayUnion(normNisn(item.nisn)),updatedAt:serverTimestamp(),updatedBy:user?.email||'abishaqdaf@gmail.com'},{merge:true});await batch.commit();setNotice('Berhasil: akun '+item.email+' diaktifkan dan penghubung wali-anak dibuat otomatis.');}catch(e:any){setNotice('Persetujuan gagal: '+(e?.code||'')+' — '+(e?.message||'Periksa Rules Firestore untuk user_approvals dan wali_links.'));}finally{setAdminBusy('');}}
 useEffect(()=>{if(!isAdminUser)return;const q=query(collection(db,'wali_edit_requests'),where('status','==','MENUNGGU'));return onSnapshot(q,s=>setEditRequests(s.docs.map(x=>({id:x.id,...x.data()} as EditRequest))),e=>setNotice('Gagal memuat koreksi data: '+e.message));},[isAdminUser]);
 async function decideEdit(item:EditRequest,accept:boolean){setAdminBusy(item.id);setNotice('');try{const batch=writeBatch(db);if(accept){const ref=doc(db,'wali_links',item.waliUid);const snap=await getDoc(ref);const current:string[]=snap.exists()?(snap.data().nisnList||[]).map(normNisn):[];const list=[...new Set([...current.filter(n=>n!==normNisn(item.oldNisn)),normNisn(item.newNisn)])];batch.set(ref,{nisnList:list,updatedAt:serverTimestamp()},{merge:true});}batch.update(doc(db,'wali_edit_requests',item.id),{status:accept?'DISETUJUI':'DITOLAK'});await batch.commit();setNotice(accept?'Data anak sudah diperbarui.':'Koreksi ditolak.');}catch(e:any){setNotice('Gagal memproses koreksi: '+e.message);}finally{setAdminBusy('');}}
 useEffect(()=>{if(!user)return;return onSnapshot(doc(db,'user_approvals',user.uid),s=>{if(s.exists()){const d=s.data();setRequestStatus(String(d.status||'MENUNGGU'));const r=String(d.reason||'');const m=r.match(/NISN=([^|]+)/);const n=r.match(/Nama anak=([^|]+)/);if(m)setNisn(m[1].trim());if(n)setChildName(n[1].trim());}else setRequestStatus('BELUM_MENGAJUKAN');},e=>setNotice('Tidak dapat membaca status pengajuan: '+e.message));},[user]);
 // NISN resmi untuk query absensi dibaca dari dokumen penghubung yang dibuat Admin,
 // bukan dari teks alasan pengajuan. Ini harus sama dengan filter yang diizinkan Rules.
 useEffect(()=>{
   if(!user||requestStatus!=='AKTIF')return;
   return onSnapshot(doc(db,'wali_links',user.uid),snap=>{
     if(!snap.exists()){setLinkedNisns([]);setAttendance([]);setNotice('Akun sudah aktif, tetapi penghubung wali-anak belum dibuat Admin. Minta Admin membuat wali_links dengan ID UID akun wali dan field nisnList.');return;}
     const raw=snap.data().nisnList;
     const values=Array.isArray(raw)?raw.map((v:any)=>String(v).trim()).filter(Boolean):[];
     setAttendance([]);setChild('');
     setLinkedNisns(values);
     if(values.length===0){setAttendance([]);setNotice('Dokumen wali_links ditemukan, tetapi nisnList masih kosong atau bukan Array. Admin perlu mengisi NISN anak yang sudah diverifikasi.');}
     else setNotice('');
   },e=>setNotice('Tidak dapat membaca penghubung wali-anak: '+e.code+' — '+e.message));
 },[user,requestStatus]);
 useEffect(()=>{
   if(!user||requestStatus!=='AKTIF'||linkedNisns.length===0)return;
   // Hindari Composite Index nisn + tanggal; filter tetap dilakukan Firestore,
   // sedangkan pengurutan tanggal dilakukan di browser.
   const q=query(collection(db,'wali_absensi'),where('nisn','in',linkedNisns.slice(0,30)));
   return onSnapshot(q,s=>{
     const rows=s.docs.map(d=>({id:d.id,...d.data()} as Attendance));
     rows.sort((a,b)=>String(b.tanggal||'').localeCompare(String(a.tanggal||'')));
     setAttendance(rows);
     setNotice('');
   },e=>setNotice('Query absensi ditolak: '+e.code+' — '+e.message+' Pastikan Rules mengizinkan nisn yang ada di wali_links/'+user.uid+'/nisnList.'));
 },[user,requestStatus,linkedNisns]);
 async function apply(e:React.FormEvent){e.preventDefault();if(!user||!nisn.trim()||!childName.trim())return;setNotice('');try{await setDoc(doc(db,'user_approvals',user.uid),{id:user.uid,email:user.email||'',name:user.displayName||user.email||'',photoURL:user.photoURL||'',role:'WALI',reason:`Pengajuan wali santri | NISN=${normNisn(nisn)} | Nama anak=${childName.trim()}`,status:'MENUNGGU',requestedAt:Date.now()},{merge:false});setRequestStatus('MENUNGGU');setNotice('Pengajuan berhasil dikirim. Tunggu persetujuan Admin PKBM.');}catch(e:any){setNotice('Pengajuan gagal: '+(e?.message||'Periksa aturan Firestore.'));}}
 async function submitChildEdit(e:React.FormEvent){
   e.preventDefault(); if(!user||!editNisn.trim()||!editChildName.trim())return;
   setSavingEdit(true);setNotice('');
   try{
     await addDoc(collection(db,'wali_edit_requests'),{waliUid:user.uid,waliEmail:user.email||'',waliName:user.displayName||'',oldNisn:activeChild||linkedNisns[0]||nisn,newNisn:normNisn(editNisn),childName:editChildName.trim(),status:'MENUNGGU',requestedAt:serverTimestamp()});
     setEditOpen(false);setNotice('Perubahan data berhasil diajukan. Admin perlu memverifikasi NISN dan memperbarui hubungan wali-anak sebelum absensi tampil.');
   }catch(e:any){setNotice('Pengajuan perubahan gagal: '+(e?.message||'Periksa Rules wali_edit_requests.'));}
   finally{setSavingEdit(false);}
 }

 const children=useMemo(()=>[...new Map(attendance.map(a=>[a.nisn,a.namaSiswa])).entries()],[attendance]);
 const activeChild=children.some(c=>c[0]===child)?child:(children[0]?.[0]||'');
 const childAttendance=useMemo(()=>attendance.filter(a=>a.nisn===activeChild),[attendance,activeChild]);
 const monthAttendance=useMemo(()=>childAttendance.filter(a=>String(a.tanggal||'').startsWith(month)),[childAttendance,month]);
 const todayAttendance=childAttendance.filter(a=>a.tanggal===localDate());
 const stats=useMemo(()=>({
   hadir:monthAttendance.filter(a=>a.status?.toLowerCase()==='hadir').length,
   izin:monthAttendance.filter(a=>a.status?.toLowerCase()==='izin').length,
   sakit:monthAttendance.filter(a=>a.status?.toLowerCase()==='sakit').length,
   alpa:monthAttendance.filter(a=>a.status?.toLowerCase()==='alpa').length
 }),[monthAttendance]);
 const monthLabel=new Intl.DateTimeFormat('id-ID',{month:'long',year:'numeric'}).format(new Date(month+'-01T00:00:00'));
 if(loading)return <main className="center"><div className="loading-mark"><GraduationCap/><span>Menyiapkan portal wali…</span></div></main>;
 if(!user)return <main className="login"><div className="login-glow glow-one"/><div className="login-glow glow-two"/><section className="hero"><div className="brand brand-light"><div className="brand-icon"><img src="https://www.image2url.com/r2/default/images/1797737365605-e146585c-d824-4a2f-8eb6-bf32e75fef94.png" alt="Logo" className="brand-logo"/></div><span><b>DARUL HIKAM</b><small>PORTAL WALI SANTRI</small></span></div><div className="hero-copy"><span className="eyebrow"><Sparkles size={14}/> LAYANAN INFORMASI WALI</span><h1>Kehadiran buah hati,<br/><em>dalam genggaman.</em></h1><p>Pantau perjalanan belajar dan kehadiran putra-putri Anda dengan mudah, aman, dan nyaman.</p></div><button className="google" onClick={()=>signInWithPopup(auth,googleProvider).catch(e=>setNotice('Gagal masuk: '+e.code))}><span className="google-g">G</span> Masuk dengan Google</button><small className="login-note">Gunakan akun Gmail yang terdaftar sebagai wali santri.</small>{notice&&<small className="login-note" role="alert">{notice}</small>}<div className="hero-bottom"><ShieldCheck size={15}/> Akses pribadi dan terlindungi</div></section><div className="login-caption">PONDOK PESANTREN DARUL HIKAM <span>•</span> KEBUMEN</div></main>;
 if(isAdminUser)return <main className="shell">
  <header className="topbar"><div className="brand"><div className="brand-icon"><img src="https://www.image2url.com/r2/default/images/1797737365605-e146585c-d824-4a2f-8eb6-bf32e75fef94.png" alt="Logo" className="brand-logo"/></div><span><b>ADMIN PORTAL WALI</b><small>DARUL HIKAM · PENGELOLAAN AKSES</small></span></div><button className="logout" onClick={()=>signOut(auth)}><LogOut size={16}/><span>Keluar</span></button></header>
  <section className="welcome"><div className="welcome-pattern"/><div className="welcome-content"><div className="welcome-kicker"><span className="welcome-dot"/> PANEL ADMIN</div><p>Assalamu’alaikum,</p><h1>Admin Utama</h1><span className="welcome-sub">Setujui akun wali dan hubungkan NISN anak secara otomatis.</span></div><div className="welcome-art"><div className="art-ring"><ShieldCheck/></div></div></section>
  {notice&&<div className="notice"><AlertCircle size={18}/><span>{notice}</span></div>}
  <section className="panel history-panel"><div className="section-title-row history-heading"><div><span className="section-kicker">VERIFIKASI AKUN</span><h2>Permintaan wali menunggu</h2></div><span className="record-count">{adminRequests.length} permintaan</span></div><p className="history-desc">Saat Admin menyetujui, sistem mengubah status menjadi AKTIF dan membuat <b>wali_links</b> menggunakan UID akun wali beserta NISN anak dalam satu proses.</p>
  {adminRequests.length===0?<div className="empty"><div className="empty-icon"><CheckCircle2/></div><b>Tidak ada permintaan menunggu</b><p>Permintaan wali yang baru masuk akan tampil di sini.</p></div>:<div className="attendance-list">{adminRequests.map(item=><div className="attendance-item admin-request" key={item.id}><div className="date-badge"><UserRound size={17}/></div><div className="attendance-detail"><b>{item.name||item.email}</b><small>{item.email} · {item.childName||'Nama anak belum terbaca'} · NISN {item.nisn||'Belum diisi'}</small><small className="uid-line">UID: {item.id}</small></div><button className="primary admin-approve" disabled={adminBusy===item.id||!item.nisn} onClick={()=>approveWaliRequest(item)}>{adminBusy===item.id?'Memproses…':'Setujui & hubungkan'}</button></div>)}</div>}</section>
  <section className="panel history-panel"><div className="section-title-row history-heading"><div><span className="section-kicker">PEMERIKSAAN AKUN LAMA</span><h2>Wali aktif belum terhubung</h2></div><span className="record-count">{activeUnlinked.length} akun</span></div><p className="history-desc">Bagian ini membantu akun yang sudah berstatus AKTIF sebelum fitur otomatis dipasang. Admin dapat membuat penghubung tanpa membuka Firebase Console.</p>{activeUnlinked.length===0?<div className="empty"><div className="empty-icon"><CheckCircle2/></div><b>Semua akun aktif sudah memiliki penghubung</b><p>Tidak ada akun aktif yang perlu ditautkan.</p></div>:<div className="attendance-list">{activeUnlinked.map(item=><div className="attendance-item admin-request" key={item.id}><div className="date-badge"><UserRound size={17}/></div><div className="attendance-detail"><b>{item.name||item.email}</b><small>{item.email} · {item.childName||'Nama anak tidak terbaca'} · NISN {item.nisn||'Perlu verifikasi NISN'}</small></div><button className="primary admin-approve" disabled={adminBusy===item.id||!item.nisn} onClick={()=>linkExistingWali(item)}>{adminBusy===item.id?'Memproses…':'Buat penghubung'}</button></div>)}</div>}</section>
  <section className="panel history-panel"><div className="section-title-row history-heading"><div><span className="section-kicker">KOREKSI DATA</span><h2>Perubahan NISN anak</h2></div><span className="record-count">{editRequests.length} permintaan</span></div>{editRequests.length===0?<p className="history-desc">Tidak ada koreksi menunggu.</p>:<div className="attendance-list">{editRequests.map(item=><div className="attendance-item admin-request" key={item.id}><div className="date-badge"><UserRound size={17}/></div><div className="attendance-detail"><b>{item.childName}</b><small>{item.waliEmail} · NISN {item.oldNisn} → {item.newNisn}</small></div><button className="primary admin-approve" disabled={adminBusy===item.id} onClick={()=>decideEdit(item,true)}>Setujui</button><button className="edit-child-btn" disabled={adminBusy===item.id} onClick={()=>decideEdit(item,false)}>Tolak</button></div>)}</div>}</section>
  <footer><div className="footer-mark"><GraduationCap size={17}/></div><span><b>DARUL HIKAM</b><small>Panel Admin Portal Wali Santri</small></span></footer>
 </main>;
 return <main className="shell">
  <header className="topbar"><div className="brand"><div className="brand-icon"><img src="https://www.image2url.com/r2/default/images/1797737365605-e146585c-d824-4a2f-8eb6-bf32e75fef94.png" alt="Logo" className="brand-logo"/></div><span><b>PORTAL WALI SANTRI</b><small>DARUL HIKAM · KEBUMEN</small></span></div><button className="logout" onClick={()=>signOut(auth)}><LogOut size={16}/><span>Keluar</span></button></header>
  <section className="welcome"><div className="welcome-pattern"/><div className="welcome-content"><div className="welcome-kicker"><span className="welcome-dot"/> PORTAL INFORMASI WALI</div><p>Assalamu’alaikum,</p><h1>{user.displayName||user.email}</h1><span className="welcome-sub">Semoga hari Anda dipenuhi keberkahan.</span></div><div className="welcome-art"><div className="art-ring"><HeartHandshake/></div></div></section>
  {notice&&<div className="notice"><AlertCircle size={18}/><span>{notice}</span></div>}
  {requestStatus==='BELUM_MENGAJUKAN'||requestStatus==='DITOLAK'?<section className="panel application-panel"><div className="section-heading"><div className="heading-icon"><ShieldCheck/></div><div><span className="section-kicker">AKSES WALI SANTRI</span><h2>Pengajuan akses</h2></div></div><p>Lengkapi data putra-putri Anda. Admin PKBM akan memeriksa dan menyetujui pengajuan sebelum data kehadiran dapat dilihat.</p><form onSubmit={apply}><label>NISN anak</label><input value={nisn} onChange={e=>setNisn(e.target.value)} inputMode="numeric" placeholder="Masukkan NISN anak" required/><label>Nama lengkap anak</label><input value={childName} onChange={e=>setChildName(e.target.value)} placeholder="Sesuai data sekolah" required/><button className="primary">Kirim pengajuan <span>→</span></button></form></section>:requestStatus!=='AKTIF'?<section className="panel pending"><div className="pending-icon"><Clock3/></div><span className="section-kicker">PROSES VERIFIKASI</span><h2>Pengajuan sedang diperiksa</h2><p>Akun Anda sedang menunggu persetujuan Admin PKBM Darul Hikam. Setelah disetujui, informasi kehadiran anak akan tampil di halaman ini.</p><div className="pending-status"><span className="pulse-dot"/> Status pengajuan: <b>{requestStatus}</b></div></section>:<>
  <section className="student-strip"><div className="student-avatar"><UserRound/></div><div className="student-info"><span className="section-kicker">DATA SANTRI TERHUBUNG</span><h2>{childAttendance[0]?.namaSiswa||childName||'Santri Darul Hikam'}</h2><p>NISN {activeChild||linkedNisns[0]||nisn}{childAttendance[0]?.kelas?' · '+childAttendance[0].kelas:''}</p></div><div className="student-actions"><div className="approved"><CheckCircle2 size={16}/><span>Terverifikasi</span></div><button className="edit-child-btn" onClick={()=>{setEditNisn(activeChild||linkedNisns[0]||nisn);setEditChildName(childName);setEditOpen(v=>!v)}}>{editOpen?'Tutup':'Edit data'}</button></div></section>
  {editOpen&&<section className="panel edit-panel"><div className="section-heading"><div className="heading-icon"><UserRound/></div><div><span className="section-kicker">PEMBARUAN DATA SANTRI</span><h2>Edit NISN dan nama anak</h2></div></div><p>Ajukan koreksi jika NISN atau nama belum sesuai. Perubahan tidak langsung mengubah data absensi; Admin akan memeriksa dan memperbarui tautan wali-anak.</p><form onSubmit={submitChildEdit}><label>Nomor NISN</label><input value={editNisn} onChange={e=>setEditNisn(e.target.value)} inputMode="numeric" required/><label>Nama lengkap murid</label><input value={editChildName} onChange={e=>setEditChildName(e.target.value)} required/><button className="primary" disabled={savingEdit}>{savingEdit?'Mengirim…':'Kirim perubahan untuk diverifikasi'} <span>→</span></button></form></section>}
  {children.length>1&&<label className="filter-row">Pilih anak<select value={activeChild} onChange={e=>setChild(e.target.value)}>{children.map(([n,name])=><option key={n} value={n}>{name}</option>)}</select></label>}
  <section className="panel today-panel"><span className="section-kicker">HARI INI · {prettyDate(localDate())}</span>{todayAttendance.length===0?<p>Belum ada absensi yang dicatat guru hari ini.</p>:<div className="attendance-list">{todayAttendance.map(a=><div className="attendance-item" key={a.id}><div className="date-badge"><CalendarCheck2 size={17}/></div><div className="attendance-detail"><b>{a.mapel||'Kehadiran'}</b><small>{a.namaGuru}</small></div><span className={'status '+statusClass(a.status)}>{a.status}</span></div>)}</div>}</section>
  <div className="section-title-row"><div><span className="section-kicker">RINGKASAN KEHADIRAN</span><h2>Rekap kehadiran</h2></div><label className="month-pill"><CalendarDays size={14}/><input type="month" aria-label="Pilih bulan" value={month} max={localDate().slice(0,7)} onChange={e=>setMonth(e.target.value||localDate().slice(0,7))}/></label></div>
  <section className="stats-grid">
   <div className="stat-card stat-hadir"><div className="stat-top"><span>Hadir</span><span className="stat-icon"><CheckCircle2/></span></div><strong>{stats.hadir}</strong><small>Catatan kehadiran</small></div>
   <div className="stat-card stat-izin"><div className="stat-top"><span>Izin</span><span className="stat-icon"><CalendarCheck2/></span></div><strong>{stats.izin}</strong><small>Izin tercatat</small></div>
   <div className="stat-card stat-sakit"><div className="stat-top"><span>Sakit</span><span className="stat-icon"><HeartHandshake/></span></div><strong>{stats.sakit}</strong><small>Sakit tercatat</small></div>
   <div className="stat-card stat-alpa"><div className="stat-top"><span>Alpa</span><span className="stat-icon"><AlertCircle/></span></div><strong>{stats.alpa}</strong><small>Tanpa keterangan</small></div>
  </section>
  <section className="panel history-panel"><div className="section-title-row history-heading"><div><span className="section-kicker">CATATAN GURU</span><h2>Riwayat kehadiran</h2></div><span className="record-count">{monthAttendance.length} catatan</span></div><p className="history-desc">Catatan guru untuk {monthLabel}.</p>{monthAttendance.length===0?<div className="empty"><div className="empty-icon"><BookOpen/></div><b>Belum ada catatan kehadiran</b><p>Data akan muncul setelah guru mencatat kehadiran santri.</p></div>:<div className="attendance-list">{monthAttendance.map(a=><div className="attendance-item" key={a.id}><div className="date-badge"><CalendarDays size={17}/></div><div className="attendance-detail"><b>{prettyDate(a.tanggal)}</b><small>{a.namaSiswa} {a.mapel?' · '+a.mapel:''}{a.namaGuru?' · '+a.namaGuru:''}</small></div><span className={'status '+statusClass(a.status)}>{a.status}</span></div>)}</div>}</section>
  </>}
  <footer><div className="footer-mark"><GraduationCap size={17}/></div><span><b>DARUL HIKAM</b><small>Akses pribadi wali santri · Informasi kehadiran terpercaya</small></span></footer>
 </main>;
}
