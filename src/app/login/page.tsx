import LoginForm from "./login-form";
export default function LoginPage() {
  return <main className="min-h-screen flex items-center justify-center p-5" style={{background:"linear-gradient(135deg,#0e4533,#176044 60%,#e8eee9)"}}>
    <div className="w-full max-w-md">
      <div className="text-center text-white mb-7">
        <div className="mx-auto w-16 h-16 rounded-2xl bg-white text-emerald-900 flex items-center justify-center text-xl font-black shadow-lg">DH</div>
        <h1 className="text-2xl font-bold mt-4">DARUL HIKAM</h1>
        <p className="text-sm text-emerald-100 mt-1">Sistem Informasi Manajemen Pesantren</p>
        <p className="text-xs text-emerald-200 mt-1">Kebumen · Jawa Tengah</p>
      </div>
      <LoginForm />
      <p className="text-center text-xs text-emerald-100 mt-5">Akses terbatas untuk administrator dan pengurus resmi.</p>
    </div>
  </main>;
}
