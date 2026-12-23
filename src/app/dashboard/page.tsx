"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, type User } from "firebase/auth";
import { collection, doc, getDoc, getDocs, query, where } from "firebase/firestore";
import { auth, db } from "@/lib/firebase";
import DashboardShell from "./shell";

type Stats = { students:number; applicants:number; paid:number; attendance:number };
export default function DashboardPage() {
  const router = useRouter();
  const [user,setUser] = useState<User|null>(null);
  const [name,setName] = useState("Pengurus");
  const [role,setRole] = useState("pengurus");
  const [stats,setStats] = useState<Stats>({students:0,applicants:0,paid:0,attendance:0});
  const [loading,setLoading] = useState(true);
  const [error,setError] = useState("");

  useEffect(() => {
    return onAuthStateChanged(auth, async current => {
      if (!current) { router.replace("/login"); return; }
      setUser(current);
      try {
        const profileSnap = await getDoc(doc(db,"userProfiles",current.uid));
        if (!profileSnap.exists() || !["admin","pengurus"].includes(String(profileSnap.data().role))) {
          await auth.signOut(); router.replace("/login"); return;
        }
        const profile = profileSnap.data();
        setName(String(profile.name || current.displayName || current.email || "Pengurus"));
        setRole(String(profile.role));
        const today = new Date(); today.setHours(0,0,0,0);
        const [students,applicants,payments,attendance] = await Promise.all([
          getDocs(query(collection(db,"students"),where("status","==","AKTIF"))),
          getDocs(query(collection(db,"registrations"),where("status","in",["BARU","DIVERIFIKASI","SELEKSI"]))),
          getDocs(query(collection(db,"payments"),where("status","==","LUNAS"))),
          getDocs(query(collection(db,"attendance"),where("date","==",today.toISOString().slice(0,10)),where("status","==","HADIR")))
        ]);
        const month = today.getMonth(), year = today.getFullYear();
        const paid = payments.docs.reduce((sum,d) => {
          const p=d.data(); const date=p.paidAt?.toDate?.() as Date|undefined;
          return date && date.getMonth()===month && date.getFullYear()===year ? sum+Number(p.amount||0) : sum;
        },0);
        setStats({students:students.size,applicants:applicants.size,paid,attendance:attendance.size});
      } catch(e) {
        setError("Data belum dapat dimuat. Periksa koleksi Firestore dan Security Rules. " + (e instanceof Error ? e.message : ""));
      } finally { setLoading(false); }
    });
  },[router]);

  if (loading) return <main className="min-h-screen grid place-items-center text-slate-600">Memuat dashboard Darul Hikam…</main>;
  if (!user) return null;
  return <><DashboardShell user={{name,email:user.email||"" ,role}} stats={stats}/>{error && <div className="fixed bottom-3 right-3 max-w-lg rounded-xl bg-amber-50 border border-amber-200 p-4 text-sm text-amber-900 shadow">{error}</div>}</>;
}
