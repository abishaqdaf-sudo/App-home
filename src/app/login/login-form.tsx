"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { onAuthStateChanged, signInWithEmailAndPassword, signInWithPopup } from "firebase/auth";
import { doc, getDoc } from "firebase/firestore";
import { auth, db, googleProvider } from "@/lib/firebase";

export default function LoginForm() {
  const [email,setEmail] = useState("");
  const [password,setPassword] = useState("");
  const [error,setError] = useState("");
  const [busy,setBusy] = useState(false);
  const router = useRouter();

  useEffect(() => {
    return onAuthStateChanged(auth, async user => {
      if (!user) return;
      try {
        const profile = await getDoc(doc(db,"userProfiles",user.uid));
        if (profile.exists() && ["admin","pengurus"].includes(String(profile.data().role))) router.replace("/dashboard");
        else {
          await auth.signOut();
          setError("Akun berhasil dikenali, tetapi belum diberi peran admin/pengurus. Hubungi administrator utama.");
        }
      } catch {
        setError("Tidak dapat memeriksa hak akses. Pastikan Firestore Rules sudah dipasang.");
      }
    });
  },[router]);

  async function handleEmail(e:React.FormEvent) {
    e.preventDefault(); setError(""); setBusy(true);
    try {
      const result = await signInWithEmailAndPassword(auth,email.trim(),password);
      const profile = await getDoc(doc(db,"userProfiles",result.user.uid));
      if (!profile.exists() || !["admin","pengurus"].includes(String(profile.data().role))) {
        await auth.signOut();
        throw new Error("Akun belum memiliki hak akses. Hubungi administrator utama.");
      }
      router.replace("/dashboard");
    } catch(err) { setError(err instanceof Error ? err.message : "Login gagal."); }
    finally { setBusy(false); }
  }

  async function handleGoogle() {
    setError(""); setBusy(true);
    try {
      const result = await signInWithPopup(auth,googleProvider);
      const profile = await getDoc(doc(db,"userProfiles",result.user.uid));
      if (!profile.exists() || !["admin","pengurus"].includes(String(profile.data().role))) {
        await auth.signOut();
        throw new Error("Akun Google belum didaftarkan sebagai admin/pengurus di Firestore.");
      }
      router.replace("/dashboard");
    } catch(err) { setError(err instanceof Error ? err.message : "Login Google gagal."); }
    finally { setBusy(false); }
  }

  return <div className="bg-white rounded-2xl p-7 shadow-2xl space-y-4">
    <div><h2 className="text-xl font-bold">Masuk Administrator</h2><p className="text-sm text-slate-500 mt-1">Gunakan email resmi atau akun Google yang telah diberi akses.</p></div>
    <form onSubmit={handleEmail} className="space-y-4">
      <label className="block text-sm font-semibold">Email
        <input className="dh-input mt-2" type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required />
      </label>
      <label className="block text-sm font-semibold">Password
        <input className="dh-input mt-2" type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required />
      </label>
      <button className="dh-button w-full disabled:opacity-60" disabled={busy}>{busy ? "Memeriksa..." : "Masuk dengan Email"}</button>
    </form>
    <div className="flex items-center gap-3 text-xs text-slate-400"><span className="h-px bg-slate-200 flex-1"/><span>ATAU</span><span className="h-px bg-slate-200 flex-1"/></div>
    <button type="button" onClick={handleGoogle} disabled={busy} className="w-full border border-slate-300 rounded-lg p-3 font-semibold text-sm hover:bg-slate-50 disabled:opacity-60">Masuk dengan Google</button>
    {error && <p role="alert" className="text-sm text-red-700 bg-red-50 rounded-lg p-3 break-words">{error}</p>}
    <p className="text-xs text-slate-400 text-center">Pendaftaran akun dilakukan oleh administrator. Tidak tersedia registrasi publik.</p>
  </div>;
}
