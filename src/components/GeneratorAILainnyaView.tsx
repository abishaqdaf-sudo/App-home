import React from "react";
import { Bot, Sparkles, FileQuestion, FileText, ClipboardList, BookOpen, ArrowRight, Wand2 } from "lucide-react";

interface Props { onNavigate: (tab: string) => void; }

export const GeneratorAILainnyaView: React.FC<Props> = ({ onNavigate }) => {
  const tools = [
    { id: "soalai", title: "Generator Soal AI", desc: "Susun soal, lembar jawaban, dan kunci jawaban siap cetak.", icon: FileQuestion, tone: "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300" },
    { id: "lkpdai", title: "Generator LKPD AI", desc: "Buat lembar kerja peserta didik sesuai materi dan jenjang.", icon: ClipboardList, tone: "bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-300" },
    { id: "modulai", title: "Modul Ajar AI", desc: "Rancang modul ajar dan kegiatan pembelajaran.", icon: BookOpen, tone: "bg-violet-100 text-violet-700 dark:bg-violet-900/40 dark:text-violet-300" },
    { id: "perangkat_ai", title: "Perangkat Ajar AI", desc: "Buat perangkat pembelajaran secara terstruktur.", icon: FileText, tone: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300" },
    { id: "kokurikuler_ai", title: "Modul Kokurikuler", desc: "Susun rancangan kegiatan kokurikuler lintas mata pelajaran.", icon: Sparkles, tone: "bg-pink-100 text-pink-700 dark:bg-pink-900/40 dark:text-pink-300" },
    { id: "asistenai", title: "Asisten Guru AI", desc: "Diskusikan materi, strategi mengajar, dan kebutuhan kelas.", icon: Bot, tone: "bg-cyan-100 text-cyan-700 dark:bg-cyan-900/40 dark:text-cyan-300" },
    { id: "perangkat_kbc", title: "Perangkat Ajar KBC", desc: "Susun perangkat ajar berbasis Kurikulum Berbasis Cinta.", icon: Wand2, tone: "bg-orange-100 text-orange-700 dark:bg-orange-900/40 dark:text-orange-300" },
  ];

  return (
    <div className="space-y-6">
      <section className="rounded-3xl bg-gradient-to-br from-slate-950 via-blue-950 to-indigo-900 p-6 sm:p-8 text-white shadow-xl">
        <div className="max-w-3xl space-y-3">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-blue-100"><Sparkles className="h-4 w-4" /> RUANG KERJA AI PKBM DARUL HIKAM</span>
          <h2 className="text-2xl sm:text-3xl font-black tracking-tight">Pusat Perangkat Pembelajaran AI</h2>
          <p className="text-sm leading-relaxed text-blue-100">Pilih alat bantu pembelajaran yang tersedia di dalam aplikasi. Seluruh menu dibuka di portal PKBM Darul Hikam tanpa mengarahkan Anda ke situs pihak lain.</p>
        </div>
      </section>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {tools.map((tool) => {
          const Icon = tool.icon;
          return <article key={tool.id} className="flex min-h-[190px] flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-lg dark:border-slate-700 dark:bg-slate-800">
            <div className="flex items-start justify-between gap-3">
              <div className={`flex h-12 w-12 items-center justify-center rounded-2xl ${tool.tone}`}><Icon className="h-6 w-6" /></div>
              <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-bold uppercase tracking-wide text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">AI Tool</span>
            </div>
            <h3 className="mt-4 font-bold text-slate-900 dark:text-white">{tool.title}</h3>
            <p className="mt-1 flex-1 text-xs leading-relaxed text-slate-500 dark:text-slate-400">{tool.desc}</p>
            <button onClick={() => onNavigate(tool.id)} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-blue-700 active:scale-[0.98]">Buka Fitur <ArrowRight className="h-4 w-4" /></button>
          </article>;
        })}
      </div>
    </div>
  );
};
