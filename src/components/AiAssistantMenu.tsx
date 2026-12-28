import React, { useState } from 'react';
import { Sparkles, Send, Bot, User, Copy, Check } from 'lucide-react';
import Swal from 'sweetalert2';

export const AiAssistantMenu: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<Array<{ role: 'user' | 'assistant'; content: string }>>([
    {
      role: 'assistant',
      content: 'Halo! Saya Asisten AI Gemini untuk Guru PKBM Digital. Saya siap membantu Anda membuat Modul Ajar / RPP Kurikulum Merdeka, menyusun soal ujian, merancang strategi pembelajaran interaktif, atau membuat refleksi guru. Apa yang ingin Anda buat hari ini?'
    }
  ]);
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!prompt.trim() || loading) return;

    const userText = prompt.trim();
    setPrompt('');
    setMessages(prev => [...prev, { role: 'user', content: userText }]);
    setLoading(true);

    try {
      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt: userText })
      });
      const data = await response.json();
      if (!response.ok) {
        throw new Error(data.error || 'Gagal memanggil Asisten AI.');
      }
      setMessages(prev => [...prev, { role: 'assistant', content: data.text }]);
    } catch (err: any) {
      Swal.fire('Error AI', err.message || 'Terjadi kesalahan.', 'error');
      setMessages(prev => [...prev, { role: 'assistant', content: 'Maaf, terjadi kesalahan saat memproses permintaan Anda ke Gemini AI.' }]);
    } finally {
      setLoading(false);
    }
  };

  const handleQuickTemplate = (text: string) => {
    setPrompt(text);
  };

  const copyToClipboard = (text: string, index: number) => {
    navigator.clipboard.writeText(text);
    setCopiedIndex(index);
    setTimeout(() => setCopiedIndex(null), 2000);
  };

  return (
    <div className="p-8 space-y-6 bg-slate-950 min-h-screen text-white flex flex-col h-[calc(100vh-0px)]">
      <div className="bg-slate-900/85 border border-slate-800 rounded-3xl p-6 shadow-xl flex-shrink-0">
        <h1 className="text-2xl font-bold flex items-center gap-2">
          <Sparkles className="w-7 h-7 text-indigo-400" /> Asisten AI Guru (Gemini 2.5)
        </h1>
        <p className="text-slate-400 text-sm mt-1">
          Asisten pintar untuk menyusun perangkat pembelajaran, soal, dan materi edukatif secara instan.
        </p>

        <div className="flex flex-wrap gap-2 mt-4">
          <button
            onClick={() => handleQuickTemplate("Buatkan Modul Ajar Kurikulum Merdeka untuk mata pelajaran Matematika Kelas 10 materi Barisan dan Deret Aritmatika lengkap dengan tujuan pembelajaran dan asesmen.")}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-indigo-600/30 text-xs font-medium text-slate-300 border border-slate-700 transition"
          >
            ✨ Buat Modul Ajar Matematika
          </button>
          <button
            onClick={() => handleQuickTemplate("Buatkan 5 soal pilihan ganda tingkat HOTS (Higher Order Thinking Skills) untuk mata pelajaran Bahasa Indonesia tentang Teks Negosiasi beserta kunci jawabannya.")}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-indigo-600/30 text-xs font-medium text-slate-300 border border-slate-700 transition"
          >
            📝 Soal Ujian HOTS
          </button>
          <button
            onClick={() => handleQuickTemplate("Berikan 3 ide metode pembelajaran interaktif dan menyenangkan untuk siswa Paket C (setara SMA) di PKBM.")}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-indigo-600/30 text-xs font-medium text-slate-300 border border-slate-700 transition"
          >
            💡 Metode Pembelajaran PKBM
          </button>
        </div>
      </div>

      <div className="flex-1 bg-slate-900/80 border border-slate-800 rounded-3xl p-6 shadow-xl flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto space-y-4 pr-2 custom-scrollbar">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-10 h-10 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                msg.role === 'user' ? 'bg-indigo-600 text-white shadow-md' : 'bg-slate-800 text-indigo-400 border border-slate-700'
              }`}>
                {msg.role === 'user' ? <User className="w-5 h-5" /> : <Bot className="w-5 h-5" />}
              </div>
              <div className={`max-w-[80%] rounded-2xl p-4 text-sm leading-relaxed relative group ${
                msg.role === 'user' 
                  ? 'bg-indigo-600 text-white rounded-tr-none' 
                  : 'bg-slate-800/90 text-slate-200 border border-slate-700/60 rounded-tl-none'
              }`}>
                <div className="whitespace-pre-wrap">{msg.content}</div>
                {msg.role === 'assistant' && (
                  <button
                    onClick={() => copyToClipboard(msg.content, idx)}
                    className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-700/60 hover:bg-slate-700 text-slate-300 opacity-0 group-hover:opacity-100 transition"
                    title="Salin Teks"
                  >
                    {copiedIndex === idx ? <Check className="w-4 h-4 text-emerald-400" /> : <Copy className="w-4 h-4" />}
                  </button>
                )}
              </div>
            </div>
          ))}
          {loading && (
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-2xl bg-slate-800 text-indigo-400 border border-slate-700 flex items-center justify-center">
                <Bot className="w-5 h-5 animate-spin" />
              </div>
              <div className="bg-slate-800/90 text-slate-400 border border-slate-700/60 rounded-2xl rounded-tl-none p-4 text-sm italic">
                Gemini sedang merumuskan jawaban terbaik untuk Anda...
              </div>
            </div>
          )}
        </div>

        <form onSubmit={handleSend} className="mt-4 pt-4 border-t border-slate-800 flex gap-3">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Tuliskan permintaan untuk Asisten AI (contoh: RPP, soal, rangkuman)..."
            disabled={loading}
            className="flex-1 bg-slate-800 border border-slate-700 rounded-xl py-3 px-4 text-sm text-white focus:outline-none focus:border-indigo-500 disabled:opacity-50"
          />
          <button
            type="submit"
            disabled={loading || !prompt.trim()}
            className="bg-gradient-to-r from-indigo-600 to-blue-600 hover:from-indigo-500 hover:to-blue-500 font-semibold px-6 py-3 rounded-xl transition shadow-lg shadow-indigo-600/30 flex items-center gap-2 disabled:opacity-50"
          >
            <Send className="w-4 h-4" /> Kirim
          </button>
        </form>
      </div>
    </div>
  );
};
