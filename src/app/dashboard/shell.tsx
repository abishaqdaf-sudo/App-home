"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { signOut } from "firebase/auth";
import { auth } from "@/lib/firebase";
import { LayoutDashboard,Users,UserPlus,Wallet,CalendarCheck,BookOpen,GraduationCap,CalendarDays,House,DoorOpen,MessageCircle,Settings,Menu,LogOut,ShieldCheck } from "lucide-react";

type Props={user:{name:string;email:string;role:string};stats:{students:number;applicants:number;paid:number;attendance:number}};
const nav=[
 ["Ringkasan","Dashboard",LayoutDashboard],["Pendaftaran","Penerimaan santri baru",UserPlus],["Santri","Data induk santri",Users],
 ["Keuangan","Keuangan dan pembayaran",Wallet],["Absensi","Absensi santri",CalendarCheck],["Tahfidz","Tahfidz dan hafalan",BookOpen],
 ["Akademik","Raport dan nilai",GraduationCap],["Jadwal","Jadwal pelajaran",CalendarDays],["Asrama","Manajemen asrama",House],
 ["Perizinan","Perizinan keluar pondok",DoorOpen],["Komunikasi","Informasi wali santri",MessageCircle],["Pengaturan","Pengaturan sistem",Settings]
] as const;
const money=(n:number)=>new Intl.NumberFormat("id-ID",{style:"currency",currency:"IDR",maximumFractionDigits:0}).format(n);
export default function DashboardShell({user,stats}:Props) {
 const [active,setActive]=useState("Ringkasan"),[open,setOpen]=useState(false); const router=useRouter();
 async function logout(){await signOut(auth);router.replace("/login");}
 return <div className="min-h-screen flex">
  <aside className={`${open?"block":"hidden"} md:block fixed md:static z-20 w-64 min-h-screen bg-white border-r border-slate-200`}>
   <div className="h-20 flex items-center gap-3 px-5 border-b"><div className="w-11 h-11 rounded-xl bg-emerald-900 text-white flex items-center justify-center font-black">DH</div><div><b className="text-sm">DARUL HIKAM</b><p className="text-[10px] text-slate-500">ADMIN PANEL · KEBUMEN</p></div></div>
   <div className="px-4 pt-5 pb-2 text-[10px] font-bold tracking-widest text-slate-400">MENU UTAMA</div>
   <nav className="px-3 space-y-1">{nav.map(([key,label,Icon])=><button key={key} onClick={()=>{setActive(key);setOpen(false)}} className={`w-full flex items-center gap-3 text-left px-3 py-2.5 rounded-lg text-sm ${active===key?"bg-emerald-50 text-emerald-900 font-bold":"text-slate-600 hover:bg-slate-50"}`}><Icon size={17}/>{label}</button>)}</nav>
   <div className="absolute bottom-4 left-4 right-4 rounded-xl bg-emerald-50 p-3 text-xs text-emerald-900"><ShieldCheck size={17} className="mb-2"/><b>Sistem terlindungi</b><p className="mt-1 text-emerald-700">Akses internal pesantren.</p></div>
  </aside>
  <main className="flex-1 min-w-0">
   <header className="h-20 bg-white border-b flex items-center justify-between px-4 md:px-8"><div className="flex items-center gap-3"><button className="md:hidden p-2" onClick={()=>setOpen(!open)} aria-label="Buka menu"><Menu/></button><div><p className="text-xs text-slate-500">Sistem Informasi Manajemen</p><h1 className="font-bold">{active}</h1></div></div>
    <div className="flex items-center gap-3"><span className="hidden sm:block text-right"><b className="block text-sm">{user.name}</b><small className="text-slate-500">{user.role} · {user.email}</small></span><div className="w-9 h-9 rounded-full bg-emerald-100 text-emerald-900 flex items-center justify-center font-bold">{user.name.slice(0,1).toUpperCase()}</div><button onClick={logout} title="Keluar" className="p-2 text-slate-500 hover:text-red-700"><LogOut size={18}/></button></div>
   </header>
   <div className="p-4 md:p-8 max-w-7xl mx-auto">
    {active==="Ringkasan"?<>
     <div className="rounded-2xl p-6 md:p-8 text-white mb-6" style={{background:"linear-gradient(110deg,#104b37,#1b7050)"}}><p className="text-emerald-100 text-sm">Assalamu'alaikum, {user.name}</p><h2 className="text-2xl md:text-3xl font-bold mt-2">Selamat datang di Darul Hikam</h2><p className="text-sm text-emerald-100 mt-2">Panel administrasi Pondok Pesantren Darul Hikam, Kebumen.</p><div className="text-xs text-amber-200 mt-5">“Membangun generasi Qur'ani, berilmu, dan berakhlak mulia.”</div></div>
     <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4"><Stat icon={<Users/>} label="Santri aktif" value={stats.students.toLocaleString("id-ID")}/><Stat icon={<UserPlus/>} label="Pendaftar diproses" value={stats.applicants.toLocaleString("id-ID")}/><Stat icon={<Wallet/>} label="Pembayaran bulan ini" value={money(stats.paid)}/><Stat icon={<CalendarCheck/>} label="Hadir hari ini" value={stats.attendance.toLocaleString("id-ID")}/></div>
     <div className="grid lg:grid-cols-3 gap-4 mt-6"><div className="dh-card p-5 lg:col-span-2"><h3 className="font-bold">Akses modul administrasi</h3><p className="text-sm text-slate-500 mt-1">Pilih modul pada menu samping untuk mengelola layanan pesantren.</p><div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5">{nav.slice(1,7).map(([key,label,Icon])=><button key={key} onClick={()=>setActive(key)} className="border rounded-xl p-3 text-left hover:bg-emerald-50 hover:border-emerald-200"><Icon className="text-emerald-800" size={20}/><b className="text-xs block mt-3">{label}</b></button>)}</div></div>
      <div className="dh-card p-5"><h3 className="font-bold">Informasi sistem</h3><div className="mt-4 space-y-3 text-sm"><div className="flex justify-between gap-2"><span className="text-slate-500">Aplikasi</span><b>SIM Darul Hikam</b></div><div className="flex justify-between gap-2"><span className="text-slate-500">Versi</span><b>1.1.0</b></div><div className="flex justify-between gap-2"><span className="text-slate-500">Lokasi</span><b>Kebumen</b></div><div className="flex justify-between gap-2"><span className="text-slate-500">Akses</span><b>{user.role}</b></div><div className="flex justify-between gap-2"><span className="text-slate-500">Database</span><b>Cloud Firestore</b></div></div></div>
     </div>
    </>:<div className="dh-card p-6 md:p-8"><div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-900 flex items-center justify-center"><Settings/></div><h2 className="text-xl font-bold mt-4">{nav.find(x=>x[0]===active)?.[1]}</h2><p className="text-slate-500 text-sm mt-2">Menu ini masih berupa kerangka navigasi. Form transaksi, pengelolaan data, validasi, dan alur persetujuan belum diimplementasikan.</p><p className="text-xs text-amber-700 bg-amber-50 rounded-lg p-3 mt-5">Status: belum digunakan untuk transaksi atau pencatatan operasional.</p><button className="dh-button mt-5" onClick={()=>setActive("Ringkasan")}>Kembali ke dashboard</button></div>}
   </div>
  </main>
 </div>;
}
function Stat({icon,label,value}:{icon:React.ReactNode;label:string;value:string}){return <div className="dh-card p-5"><div className="flex items-center justify-between"><span className="text-sm text-slate-500">{label}</span><span className="text-emerald-800">{icon}</span></div><div className="text-2xl font-bold mt-3">{value}</div></div>}
