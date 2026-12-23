"use client";
import { useEffect } from "react";
import { onAuthStateChanged } from "firebase/auth";
import { useRouter } from "next/navigation";
import { auth } from "@/lib/firebase";
export default function Home() {
  const router = useRouter();
  useEffect(() => onAuthStateChanged(auth, user => router.replace(user ? "/dashboard" : "/login")), [router]);
  return <main className="min-h-screen grid place-items-center text-slate-600">Memuat SIM Darul Hikam…</main>;
}
