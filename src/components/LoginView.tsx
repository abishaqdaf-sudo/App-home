import React, { useState } from "react";
import { GraduationCap, ShieldCheck, AlertCircle, Sun, Moon, Sparkles, CheckCircle2, Database, Lock, ArrowRight, UserCheck, Clock, Send, Mail, KeyRound, Eye, EyeOff } from "lucide-react";
import { signInWithGoogle, signInWithEmail, registerWithEmail, resetEmailPassword, resendCurrentEmailVerification, checkUserApprovalStatus, requestUserAccess, logOut } from "../lib/firebase";

interface LoginViewProps {
  onLoginSuccess: () => void;
  isDarkMode: boolean;
  onToggleDarkMode: () => void;
}

export const LoginView: React.FC<LoginViewProps> = ({
  onLoginSuccess,
  isDarkMode,
  onToggleDarkMode,
}) => {
  const [googleLoading, setGoogleLoading] = useState(false);
  const [emailLoading, setEmailLoading] = useState(false);
  const [authMode, setAuthMode] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [pendingUser, setPendingUser] = useState<{ uid: string; email: string; name: string; photoURL?: string } | null>(null);
  const [requestSent, setRequestSent] = useState(false);
  const [requestRole, setRequestRole] = useState("Guru");
  const [requestReason, setRequestReason] = useState("");

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setEmailLoading(true);
    setErrorMsg(null);
    setPendingUser(null);
    setRequestSent(false);
    try {
      if (authMode === "register") {
        if (!fullName.trim()) throw new Error("Nama lengkap wajib diisi.");
        if (password.length < 6) throw new Error("Kata sandi minimal 6 karakter.");
        await registerWithEmail(email, password, fullName);
        setAuthMode("login");
        setPassword("");
        setErrorMsg("Pendaftaran berhasil. Kami telah mengirim tautan verifikasi ke email Anda. Verifikasi email, lalu masuk kembali untuk mengajukan hak akses.");
        return;
      }

      const user = await signInWithEmail(email, password);
      if (!user.email) throw new Error("Akun ini tidak memiliki alamat email.");
      if (!user.emailVerified) {
        try { await resendCurrentEmailVerification(); } catch {}
        await logOut();
        setErrorMsg("Email belum diverifikasi. Tautan verifikasi telah dikirim ulang jika memungkinkan. Periksa Inbox atau Spam, lalu masuk kembali.");
        return;
      }

      const normalizedEmail = user.email.toLowerCase();
      if (normalizedEmail === "abishaqdaf@gmail.com") {
        onLoginSuccess();
        return;
      }

      const status = await checkUserApprovalStatus(user.email, user.uid);
      if (status === "AKTIF") {
        onLoginSuccess();
      } else if (status === "MENUNGGU") {
        setPendingUser({ uid: user.uid, email: user.email, name: user.displayName || user.email });
        setErrorMsg("Akun Anda sedang menunggu persetujuan Admin.");
      } else if (status === "NON AKTIF") {
        await logOut();
        setErrorMsg("Akun Anda telah dinonaktifkan oleh Admin.");
      } else {
        setPendingUser({ uid: user.uid, email: user.email, name: user.displayName || fullName || user.email });
        setErrorMsg("Akun belum memiliki hak akses. Silakan ajukan akses kepada Admin.");
      }
    } catch (err: any) {
      const code = err?.code || "";
      if (code === "auth/invalid-credential" || code === "auth/wrong-password" || code === "auth/user-not-found") {
        setErrorMsg("Email atau kata sandi tidak sesuai.");
      } else if (code === "auth/email-already-in-use") {
        setErrorMsg("Email sudah terdaftar. Silakan gunakan menu Masuk.");
      } else if (code === "auth/weak-password") {
        setErrorMsg("Kata sandi terlalu lemah. Gunakan minimal 6 karakter.");
      } else {
        setErrorMsg(err?.message || "Proses email gagal. Periksa koneksi dan pengaturan Firebase Authentication.");
      }
    } finally {
      setEmailLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    if (!email.trim()) {
      setErrorMsg("Masukkan alamat email terlebih dahulu untuk reset kata sandi.");
      return;
    }
    setEmailLoading(true);
    try {
      await resetEmailPassword(email);
      setErrorMsg("Tautan reset kata sandi telah dikirim. Periksa Inbox atau Spam.");
    } catch (err: any) {
      setErrorMsg(err?.message || "Gagal mengirim tautan reset kata sandi.");
    } finally {
      setEmailLoading(false);
    }
  };

  const handleGoogleSignIn = async () => {
    setGoogleLoading(true);
    setErrorMsg(null);
    setPendingUser(null);
    setRequestSent(false);

    try {
      const user = await signInWithGoogle();
      if (user && user.email) {
        const email = user.email.toLowerCase();
        
        // Admin bypasses approval check
        if (email === "abishaqdaf@gmail.com") {
          onLoginSuccess();
          return;
        }

        // Check user approval status in Firestore
        const status = await checkUserApprovalStatus(user.email, user.uid);
        
        if (status === "AKTIF") {
          onLoginSuccess();
        } else if (status === "MENUNGGU") {
          setPendingUser({ uid: user.uid, email: user.email, name: user.displayName || user.email, photoURL: user.photoURL || undefined });
          setErrorMsg("Akun Anda sedang MENUNGGU persetujuan aktivasi dari Admin (abishaqdaf@gmail.com). Silakan hubungi admin atau tunggu hingga diaktifkan.");
        } else if (status === "NON AKTIF") {
          await logOut();
          setErrorMsg("Akun Anda telah dinonaktifkan oleh Admin.");
        } else {
          // BELUM_MENGAJUKAN: pertahankan sesi agar permintaan dapat ditulis ke Firestore.
          setPendingUser({ uid: user.uid, email: user.email, name: user.displayName || user.email, photoURL: user.photoURL || undefined });
          setErrorMsg("Akun Google Anda belum memiliki hak akses. Klik tombol di bawah untuk meminta akses guru ke Admin.");
        }
      }
    } catch (err: any) {
      console.error("Google Sign-In failed:", err);
      if (err?.code === "auth/popup-closed-by-user") {
        setErrorMsg("Jendela login Google ditutup sebelum selesai. Silakan coba klik tombol login kembali.");
      } else if (err?.code === "auth/cancelled-popup-request") {
        setErrorMsg("Proses autentikasi Google dibatalkan.");
      } else if (err?.code === "auth/network-request-failed") {
        setErrorMsg("Koneksi jaringan terputus. Pastikan perangkat Anda terhubung ke internet.");
      } else {
        setErrorMsg(err?.message || "Gagal masuk dengan Akun Google. Pastikan popup tidak diblokir browser.");
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleRequestAccess = async () => {
    if (!pendingUser) return;
    setGoogleLoading(true);
    try {
      await requestUserAccess({ ...pendingUser, role: requestRole, reason: requestReason });
      setRequestSent(true);
      await logOut();
      setErrorMsg("Pengajuan hak akses berhasil dikirim! Status Anda saat ini MENUNGGU aktivasi dari Admin (abishaqdaf@gmail.com).");
    } catch (err: any) {
      setErrorMsg(err?.message || "Gagal mengirim permintaan hak akses.");
    } finally {
      setGoogleLoading(false);
    }
  };

  return (
    <div className="min-h-screen w-full flex flex-col justify-between bg-slate-100 dark:bg-slate-950 p-4 sm:p-6 transition-colors font-sans relative overflow-hidden">
      {/* Background Decorative Blur Spheres */}
      <div className="absolute top-[-10%] left-[-10%] w-[450px] h-[450px] bg-blue-500/10 dark:bg-blue-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-[-10%] right-[-10%] w-[500px] h-[500px] bg-amber-500/10 dark:bg-amber-600/15 rounded-full blur-3xl pointer-events-none" />

      {/* Top Bar Header (Theme Toggle + App Badge) */}
      <header className="w-full max-w-5xl mx-auto flex items-center justify-between z-20 py-2">
        <div className="flex items-center space-x-2.5">
          <div className="w-9 h-9 rounded-xl bg-amber-400 text-slate-950 font-black flex items-center justify-center shadow-md">
            <GraduationCap className="w-5 h-5 text-slate-950" />
          </div>
          <div>
            <span className="text-sm font-black text-slate-900 dark:text-white tracking-tight">
              MADRASAH DINNIYAH DARUL HIKAM
            </span>
            <span className="hidden sm:inline-block ml-2 px-2 py-0.5 rounded-full bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300 text-[10px] font-bold">
              EdAdmin Pro
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onToggleDarkMode}
          className="p-2 sm:px-3 sm:py-2 rounded-xl bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200 dark:border-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-800 transition-all shadow-xs flex items-center space-x-2 text-xs font-semibold cursor-pointer"
          aria-label="Toggle Theme"
        >
          {isDarkMode ? (
            <>
              <Sun className="w-4 h-4 text-amber-400" />
              <span className="hidden sm:inline">Tema Terang</span>
            </>
          ) : (
            <>
              <Moon className="w-4 h-4 text-indigo-600" />
              <span className="hidden sm:inline">Tema Gelap</span>
            </>
          )}
        </button>
      </header>

      {/* Main Login Card Container */}
      <main className="w-full max-w-md mx-auto z-10 my-auto py-6 space-y-6">
        {/* Brand Title */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-amber-400 text-slate-950 font-black shadow-lg shadow-amber-400/25 transform hover:scale-105 transition-transform">
            <GraduationCap className="w-9 h-9 text-slate-950" />
          </div>

          <div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white tracking-tight">
              Portal Masuk Madrasah Dinniyah Darul Hikam
            </h1>
            <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 font-medium">
              Sistem Administrasi Guru & Persetujuan Akses Terpadu
            </p>
          </div>
        </div>

        {/* Dedicated Google Auth Card */}
        <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-3xl p-6 sm:p-8 border border-slate-200/80 dark:border-slate-800 shadow-2xl space-y-6">
          <div className="space-y-1.5 text-center">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 dark:bg-blue-950/60 border border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300 text-xs font-bold">
              <UserCheck className="w-3.5 h-3.5" />
              <span>Pilih Metode Masuk: Email atau Gmail</span>
            </div>
            <h2 className="text-base sm:text-lg font-bold text-slate-900 dark:text-white pt-1">
              Masuk ke Aplikasi Guru AI
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Masuk menggunakan email dan kata sandi atau akun Google. Anggota baru harus mengajukan hak akses dan menunggu persetujuan Admin.
            </p>
          </div>

          {/* Error Alert / Access Notice */}
          {errorMsg && (
            <div className={`p-4 rounded-2xl border flex items-start space-x-3 text-xs animate-shake ${
              requestSent 
                ? "bg-emerald-50 dark:bg-emerald-950/50 border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200" 
                : "bg-amber-50 dark:bg-amber-950/50 border-amber-200 dark:border-amber-800/70 text-amber-800 dark:text-amber-200"
            }`}>
              {requestSent ? <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" /> : <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600" />}
              <div className="space-y-2 flex-1">
                <p className="font-medium leading-relaxed">{errorMsg}</p>
                {pendingUser && !requestSent && (
                  <button
                    type="button"
                    onClick={handleRequestAccess}
                    disabled={googleLoading}
                    className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs shadow-md transition-all flex items-center justify-center space-x-2 w-full cursor-pointer"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>Minta Hak Akses Guru</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {pendingUser && !requestSent && (
            <div className="p-4 rounded-2xl border border-blue-200 dark:border-blue-900 bg-blue-50/70 dark:bg-blue-950/30 space-y-3">
              <div className="text-xs font-bold text-slate-800 dark:text-slate-100">Formulir Permohonan Akses</div>
              <div className="text-[11px] text-slate-600 dark:text-slate-300">Akun: {pendingUser.email}</div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Nama lengkap
                <input value={pendingUser.name} readOnly className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              </label>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Jabatan / hubungan
                <select value={requestRole} onChange={(e) => setRequestRole(e.target.value)} className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm">
                  <option>Guru</option><option>Operator</option><option>Tenaga Kependidikan</option><option>Wali Santri</option><option>Lainnya</option>
                </select>
              </label>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">Alasan permohonan
                <textarea value={requestReason} onChange={(e) => setRequestReason(e.target.value)} rows={2} maxLength={500} placeholder="Jelaskan keperluan akses aplikasi..." className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3 py-2 text-sm" />
              </label>
            </div>
          )}

          {/* EMAIL / PASSWORD AUTHENTICATION */}
          <form onSubmit={handleEmailAuth} className="space-y-3">
            {authMode === "register" && (
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Nama lengkap
                <input value={fullName} onChange={(e) => setFullName(e.target.value)} required autoComplete="name" placeholder="Nama lengkap Anda" className="mt-1 w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-4 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500" />
              </label>
            )}
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Email
              <span className="relative block mt-1">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" placeholder="nama@email.com" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-10 pr-3 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500" />
              </span>
            </label>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              Kata sandi
              <span className="relative block mt-1">
                <KeyRound className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input type={showPassword ? "text" : "password"} value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete={authMode === "login" ? "current-password" : "new-password"} placeholder="Minimal 6 karakter" className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 pl-10 pr-11 py-3 text-sm outline-none focus:ring-2 focus:ring-blue-500" />
                <button type="button" onClick={() => setShowPassword(!showPassword)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400" aria-label="Tampilkan kata sandi">{showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
              </span>
            </label>
            <button type="submit" disabled={emailLoading || googleLoading} className="w-full py-3.5 px-4 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white font-bold text-sm rounded-2xl shadow-md flex items-center justify-center gap-2">
              {emailLoading ? <span className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" /> : <Mail className="w-4 h-4" />}
              {authMode === "login" ? "Masuk dengan Email" : "Daftar dengan Email"}
            </button>
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <button type="button" onClick={() => { setAuthMode(authMode === "login" ? "register" : "login"); setErrorMsg(null); }} className="font-bold text-blue-700 dark:text-blue-400 hover:underline">
                {authMode === "login" ? "Belum punya akun? Daftar" : "Sudah punya akun? Masuk"}
              </button>
              {authMode === "login" && <button type="button" onClick={handleForgotPassword} disabled={emailLoading} className="text-slate-500 hover:text-blue-600 hover:underline">Lupa kata sandi?</button>}
            </div>
          </form>

          <div className="flex items-center gap-3 text-[10px] font-bold text-slate-400">
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
            ATAU
            <span className="h-px flex-1 bg-slate-200 dark:bg-slate-700" />
          </div>

          {/* GOOGLE SIGN-IN PRIMARY BUTTON */}
          <div className="space-y-4">
            <button
              type="button"
              onClick={handleGoogleSignIn}
              disabled={googleLoading}
              className="w-full py-3.5 px-4 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-bold text-sm rounded-2xl border-2 border-slate-200 dark:border-slate-700 shadow-md hover:shadow-xl active:scale-[0.98] transition-all flex items-center justify-center space-x-3 disabled:opacity-60 disabled:cursor-not-allowed cursor-pointer group"
            >
              {googleLoading ? (
                <>
                  <div className="w-5 h-5 border-2 border-blue-600 border-t-transparent rounded-full animate-spin" />
                  <span>Memeriksa Akses Akun...</span>
                </>
              ) : (
                <>
                  <svg className="w-5 h-5 shrink-0" viewBox="0 0 24 24">
                    <path
                      fill="#4285F4"
                      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17z"
                    />
                    <path
                      fill="#34A853"
                      d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.88-3.05c-1.08.72-2.45 1.16-4.05 1.16-3.12 0-5.77-2.1-6.72-4.93H1.25v3.15C3.26 21.36 7.33 24 12 24z"
                    />
                    <path
                      fill="#FBBC05"
                      d="M5.28 14.27c-.25-.72-.38-1.49-.38-2.27s.13-1.55.38-2.27V6.58H1.25C.45 8.18 0 10.04 0 12s.45 3.82 1.25 5.42l4.03-3.15z"
                    />
                    <path
                      fill="#EA4335"
                      d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.33 0 3.26 2.64 1.25 6.58l4.03 3.15c.95-2.83 3.6-4.98 6.72-4.98z"
                    />
                  </svg>
                  <span className="font-extrabold text-sm text-slate-800 dark:text-white">Masuk dengan Gmail / Google</span>
                  <ArrowRight className="w-4 h-4 text-slate-400 group-hover:translate-x-1 transition-transform ml-auto" />
                </>
              )}
            </button>

            {/* Feature & Security Highlights */}
            <div className="p-4 bg-gradient-to-br from-blue-50/80 to-indigo-50/50 dark:from-blue-950/40 dark:to-indigo-950/20 border border-blue-200/80 dark:border-blue-900/50 rounded-2xl space-y-2.5 text-xs text-slate-700 dark:text-slate-300">
              <div className="flex items-center space-x-2 font-bold text-blue-900 dark:text-blue-300 text-xs">
                <Sparkles className="w-4 h-4 text-blue-600 dark:text-blue-400 shrink-0" />
                <span>Sistem Kontrol Akses Terproteksi:</span>
              </div>
              <ul className="space-y-2 text-[11px] text-slate-600 dark:text-slate-400">
                <li className="flex items-start gap-2">
                  <Database className="w-3.5 h-3.5 text-blue-600 dark:text-blue-400 shrink-0 mt-0.5" />
                  <span><strong>Akses Eksklusif:</strong> Hanya admin utama (abishaqdaf@gmail.com) dan guru teraktivasi yang dapat masuk.</span>
                </li>
                <li className="flex items-start gap-2">
                  <Lock className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                  <span><strong>Minta Hak Akses:</strong> Anggota baru dapat mengajukan aktivasi akun secara instan dari halaman login.</span>
                </li>
              </ul>
            </div>
          </div>

          {/* Security Badge */}
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex items-center justify-center space-x-2 text-[11px] text-slate-500 dark:text-slate-400 font-medium">
            <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
            <span>Terproteksi Firebase Auth & Admin Verification</span>
          </div>
        </div>
      </main>

      {/* Footer Credit Section */}
      <footer className="w-full max-w-md mx-auto text-center z-10 py-3 space-y-1">
        <p className="text-xs font-semibold text-slate-700 dark:text-slate-300">
          Madrasah Dinniyah Darul Hikam &bull; Created by <span className="text-blue-600 dark:text-blue-400 font-bold">Abi Shaqdaf</span>
        </p>
        <a
          href="https://www.darul-hikam.pages.dev"
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center text-[11px] text-slate-500 hover:text-blue-600 dark:text-slate-400 dark:hover:text-blue-400 font-mono hover:underline transition-colors font-medium"
        >
          www.darul-hikam.pages.dev
        </a>
      </footer>
    </div>
  );
};
