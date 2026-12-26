import React from "react";
import { Download, BookOpenCheck, FileText, Sparkles, ArrowRight } from "lucide-react";

interface Props { onNavigate?: (tab: string) => void; }

export const DownloadPerangkatAjarView: React.FC<Props> = ({ onNavigate }) => (
  <div className="space-y-6">
    <section className="rounded-3xl border border-indigo-800 bg-gradient-to-br from-slate-950 via-indigo-950 to-blue-900 p-6 text-white shadow-xl sm:p-8">
      <div className="max-w-3xl space-y-4">
        <span className="inline-flex items-center gap-2 rounded-full bg-amber-400 px-3 py-1 text-xs font-black uppercase tracking-wide text-slate-950"><BookOpenCheck className="h-4 w-4" /> Perangkat Pembelajaran</span>
        <h2 className="text-2xl font-black tracking-tight text-amber-300 sm:text-3xl">Pusat Perangkat Ajar</h2>
        <p className="text-sm leading-relaxed text-slate-200">Kelola dan susun perangkat pembelajaran langsung dari aplikasi PKBM Darul Hikam. Gunakan generator AI untuk membuat dokumen sesuai jenjang, mata pelajaran, dan kebutuhan kelas.</p>
        <button onClick={() => onNavigate?.("perangkat_ai")} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-amber-400 px-5 py-3 text-sm font-extrabold text-slate-950 transition hover:bg-amber-300"><Sparkles className="h-5 w-5" /> Buat Perangkat Ajar dengan AI <ArrowRight className="h-4 w-4" /></button>
      </div>
    </section>
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300"><FileText className="h-5 w-5" /></div>
        <h3 className="mt-3 font-bold text-slate-900 dark:text-white">Dokumen Perangkat Ajar</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">Susun ATP, modul ajar, rencana pembelajaran, asesmen, dan dokumen pendukung lainnya melalui menu generator.</p>
        <button onClick={() => onNavigate?.("perangkat_ai")} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-700">Buka Generator <ArrowRight className="h-4 w-4" /></button>
      </article>
      <article className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-700 dark:bg-slate-800">
        <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300"><Download className="h-5 w-5" /></div>
        <h3 className="mt-3 font-bold text-slate-900 dark:text-white">Hasil Dokumen</h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">Hasil yang dibuat pada setiap generator dapat ditinjau dan diunduh dari fitur terkait. Pengaturan identitas sekolah digunakan pada dokumen.</p>
        <button onClick={() => onNavigate?.("pengaturan")} className="mt-4 inline-flex min-h-10 items-center gap-2 rounded-lg bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700">Atur Identitas Sekolah <ArrowRight className="h-4 w-4" /></button>
      </article>
    </div>
  </div>
);
