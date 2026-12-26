import React, { useEffect, useState } from "react";
import { collection, onSnapshot } from "firebase/firestore";
import { firestore, auth, ADMIN_EMAIL, approveAccessRequest, rejectAccessRequest } from "../lib/firebase";
import { Check, X, Users } from "lucide-react";
type Request = { uid:string; email:string; nama:string; jabatan:string; status:string };
export const AdminAccessPanel: React.FC = () => {
 const [open,setOpen]=useState(false); const [items,setItems]=useState<Request[]>([]); const [busy,setBusy]=useState(""); const [message,setMessage]=useState("");
 useEffect(()=>{
  let unsubscribe: (()=>void) | undefined;
  let cancelled = false;
  const start = async () => {
   try {
    const user = auth.currentUser;
    if (!user) { setMessage("Sesi Admin belum aktif. Silakan keluar lalu masuk kembali."); return; }
    if ((user.email || "").trim().toLowerCase() !== ADMIN_EMAIL || !user.emailVerified) {
     setMessage("Panel ini hanya untuk Admin Utama abishaqdaf@gmail.com dengan email terverifikasi."); return;
    }
    // Pastikan klaim email_verified terbaru sudah ada sebelum Firestore Rules dievaluasi.
    await user.getIdToken(true);
    if (cancelled) return;
    unsubscribe = onSnapshot(collection(firestore,"darul_hikam_access_requests"),
     snap => { setItems(snap.docs.map(d=>({uid:d.id,...d.data()} as Request))); setMessage(""); },
     e => setMessage("Gagal memuat permintaan anggota: " + e.message + ". Pastikan Rules darul_hikam_access_requests sudah dipublikasikan pada proyek Firebase yang dipakai aplikasi dan pastikan Admin sudah verifikasi email.")
    );
   } catch (e:any) { if (!cancelled) setMessage(e?.message || "Gagal menyiapkan sesi Admin."); }
  };
  start();
  return ()=>{ cancelled=true; unsubscribe?.(); };
 },[]);
 const pending=items.filter(x=>x.status==="menunggu");
 const approve=async(r:Request)=>{const role=window.prompt("Tetapkan jabatan anggota:",r.jabatan||"Guru");if(!role)return;setBusy(r.uid);setMessage("");try{await approveAccessRequest(r.uid,r.email,r.name,role);setMessage(`Akses ${r.email} disetujui.`);}catch(e:any){setMessage(e.message||"Gagal menyetujui.");}finally{setBusy("");}};
 const reject=async(r:Request)=>{if(!window.confirm(`Tolak permintaan ${r.email}?`))return;setBusy(r.uid);try{await rejectAccessRequest(r.uid);setMessage(`Permintaan ${r.email} ditolak.`);}catch(e:any){setMessage(e.message||"Gagal menolak.");}finally{setBusy("");}};
 return <><button onClick={()=>setOpen(true)} className="fixed bottom-5 right-5 z-40 rounded-full bg-indigo-700 text-white px-4 py-3 shadow-xl flex items-center gap-2 font-bold text-sm"><Users className="w-4 h-4"/>Permintaan Akses <span className="bg-white text-indigo-700 rounded-full px-2 py-0.5 text-xs">{pending.length}</span></button>{open&&<div className="fixed inset-0 z-50 bg-black/50 p-3 flex items-center justify-center"><section className="bg-white dark:bg-slate-900 w-full max-w-2xl max-h-[85vh] overflow-auto rounded-2xl p-5 shadow-2xl"><div className="flex justify-between items-center mb-4"><div><h2 className="text-lg font-black dark:text-white">Permintaan Hak Akses</h2><p className="text-xs text-slate-500">Persetujuan khusus Admin Utama</p></div><button onClick={()=>setOpen(false)} className="p-2 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800"><X/></button></div>{message&&<p className="text-xs p-3 rounded-lg bg-blue-50 text-blue-700 mb-3">{message}</p>}{pending.length===0?<p className="text-sm text-slate-500 py-8 text-center">Belum ada permintaan yang menunggu persetujuan.</p>:pending.map(r=><div key={r.uid} className="border dark:border-slate-700 rounded-xl p-3 mb-3 flex flex-col sm:flex-row sm:items-center gap-3 justify-between"><div className="min-w-0"><b className="block text-sm dark:text-white">{r.nama||"Nama belum diisi"}</b><span className="block text-xs text-slate-500 break-all">{r.email}</span><span className="text-xs text-indigo-600">Meminta: {r.jabatan||"Guru"}</span></div><div className="flex gap-2"><button disabled={!!busy} onClick={()=>approve(r)} className="px-3 py-2 rounded-lg bg-emerald-600 text-white text-xs font-bold disabled:opacity-50"><Check className="inline w-3 h-3 mr-1"/>Setujui</button><button disabled={!!busy} onClick={()=>reject(r)} className="px-3 py-2 rounded-lg bg-red-600 text-white text-xs font-bold disabled:opacity-50"><X className="inline w-3 h-3 mr-1"/>Tolak</button></div></div>)}</section></div>}</>;
};
