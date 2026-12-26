import React, { useState } from "react";
import { Sparkles, FileText, Download, Loader2, ClipboardList } from "lucide-react";
import { Pengaturan } from "../types";

interface GeneratorLkpdAIViewProps { config?: Pengaturan; }

export const GeneratorLkpdAIView: React.FC<GeneratorLkpdAIViewProps> = ({ config }) => {
  const [mapel, setMapel] = useState("");
  const [kelas, setKelas] = useState("");
  const [topik, setTopik] = useState("");
  const [tujuan, setTujuan] = useState("");
  const [jumlah, setJumlah] = useState("5");
  const [hasil, setHasil] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const generate = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!mapel.trim() || !kelas.trim() || !topik.trim()) {
      setError("Mata pelajaran, kelas, dan topik wajib diisi.");
      return;
    }
    setLoading(true); setError(""); setHasil("");
    try {
      const prompt = `Buat LKPD (Lembar Kerja Peserta Didik) lengkap, siap pakai, dan terstruktur dalam Bahasa Indonesia. Sekolah: ${config?.Nama_Sekolah || "PKBM Darul Hikam"}. Guru: ${config?.Nama_Guru || "Guru Pengampu"}. Mata pelajaran: ${mapel}. Kelas/fase: ${kelas}. Topik: ${topik}. Tujuan pembelajaran: ${tujuan || "Rumuskan sesuai topik"}. Jumlah aktivitas/soal: ${jumlah}. Sertakan identitas peserta didik, petunjuk, tujuan, ringkasan materi singkat, aktivitas langkah demi langkah, pertanyaan/latihan, ruang jawaban, refleksi, dan rubrik penilaian. Gunakan format yang rapi dan bisa langsung dicetak. Jangan mengarang nama guru atau alamat sekolah.`;
      const response = await fetch("/api/ai/chat-asisten", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ message: prompt, context: { sekolah: config?.Nama_Sekolah || "PKBM Darul Hikam", guru: config?.Nama_Guru || "Guru Pengampu" } }) });
      const data = await response.json();
      if (!response.ok || data.status !== "success") throw new Error(data.message || "Generator LKPD belum dapat memproses permintaan.");
      setHasil(data.reply || "Tidak ada hasil yang dikembalikan.");
    } catch (err: any) { setError(err?.message || "Gagal menghubungi layanan AI. Periksa koneksi backend."); }
    finally { setLoading(false); }
  };

  const download = () => {
    const blob = new Blob([hasil], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a"); anchor.href = url; anchor.download = `LKPD-${(topik || "Darul-Hikam").replace(/[^a-z0-9]+/gi, "-")}.txt`; anchor.click(); URL.revokeObjectURL(url);
  };

  return <div className="space-y-6">
    <section className="rounded-3xl bg-gradient-to-br from-blue-950 via-indigo-900 to-slate-900 p-6 text-white shadow-xl sm:p-8">
      <span className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-3 py-1 text-xs font-black uppercase text-slate-950"><Sparkles className="h-4 w-4" /> AI Pembelajaran</span>
      <h2 className="mt-3 text-2xl font-black text-amber-300 sm:text-3xl">Generator LKPD AI</h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-blue-100">Buat lembar kerja peserta didik secara langsung di dalam aplikasi PKBM Darul Hikam. Hasil dapat ditinjau dan diunduh.</p>
    </section>
    <form onSubmit={generate} className="grid grid-cols-1 gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800 sm:grid-cols-2">
      <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-200">Mata Pelajaran<input value={mapel} onChange={e => setMapel(e.target.value)} placeholder="Contoh: Bahasa Indonesia" className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-normal dark:border-slate-600 dark:bg-slate-900" /></label>
      <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-200">Kelas / Fase<input value={kelas} onChange={e => setKelas(e.target.value)} placeholder="Contoh: Paket B / Fase D" className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-normal dark:border-slate-600 dark:bg-slate-900" /></label>
      <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-200 sm:col-span-2">Topik / Materi<input value={topik} onChange={e => setTopik(e.target.value)} placeholder="Masukkan topik pembelajaran" className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-normal dark:border-slate-600 dark:bg-slate-900" /></label>
      <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-200 sm:col-span-2">Tujuan Pembelajaran<textarea value={tujuan} onChange={e => setTujuan(e.target.value)} rows={3} placeholder="Tuliskan tujuan pembelajaran (opsional)" className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-normal dark:border-slate-600 dark:bg-slate-900" /></label>
      <label className="space-y-1 text-xs font-bold text-slate-700 dark:text-slate-200">Jumlah aktivitas / soal<select value={jumlah} onChange={e => setJumlah(e.target.value)} className="w-full rounded-xl border border-slate-300 bg-white px-3 py-3 text-sm font-normal dark:border-slate-600 dark:bg-slate-900"><option value="5">5</option><option value="10">10</option><option value="15">15</option><option value="20">20</option></select></label>
      <div className="flex items-end"><button type="submit" disabled={loading} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 py-3 text-sm font-bold text-white hover:bg-blue-700 disabled:opacity-60">{loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}{loading ? "Menyusun LKPD..." : "Buat LKPD dengan AI"}</button></div>
      {error && <p className="text-xs font-semibold text-red-600 sm:col-span-2">{error}</p>}
    </form>
    {hasil && <section className="space-y-3 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
      <div className="flex flex-wrap items-center justify-between gap-3"><h3 className="flex items-center gap-2 font-bold text-slate-900 dark:text-white"><ClipboardList className="h-5 w-5 text-blue-600" /> Hasil LKPD</h3><button onClick={download} className="inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"><Download className="h-4 w-4" /> Unduh TXT</button></div>
      <pre className="max-h-[650px] overflow-auto whitespace-pre-wrap rounded-xl bg-slate-50 p-4 text-sm leading-relaxed text-slate-800 dark:bg-slate-900 dark:text-slate-100">{hasil}</pre>
    </section>}
  </div>;
};
