import React, { useState, useRef } from 'react';
import { 
  Sparkles, 
  Send, 
  Bot, 
  User, 
  Copy, 
  Check, 
  Paperclip, 
  Camera, 
  Mic, 
  MicOff, 
  Clipboard, 
  Edit3, 
  ThumbsUp, 
  ThumbsDown, 
  Share2, 
  X,
  FileText
} from 'lucide-react';
import Swal from 'sweetalert2';

export const AiAssistantMenu: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [messages, setMessages] = useState<Array<{ 
    role: 'user' | 'assistant'; 
    content: string; 
    file?: { name: string; type: string; url?: string };
    liked?: boolean;
    disliked?: boolean;
  }>>([
    {
      role: 'assistant',
      content: 'Halo! Saya Asisten AI ChatGPT & Gemini PKBM Darul Hikam. Saya siap membantu Anda membuat Modul Ajar / RPP Kurikulum Merdeka, menyusun soal ujian HOTS, merancang strategi pembelajaran interaktif, atau membuat refleksi guru. Ada yang bisa saya bantu hari ini?'
    }
  ]);
  const [loading, setLoading] = useState(false);
  const [copiedIndex, setCopiedIndex] = useState<number | null>(null);
  const [editingIndex, setEditingIndex] = useState<number | null>(null);
  const [editContent, setEditContent] = useState('');
  const [attachedFile, setAttachedFile] = useState<{ name: string; type: string; url?: string } | null>(null);
  const [isRecording, setIsRecording] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if ((!prompt.trim() && !attachedFile) || loading) return;

    const userText = prompt.trim() || (attachedFile ? `[Lampiran File: ${attachedFile.name}]` : '');
    const fileToSend = attachedFile;
    setPrompt('');
    setAttachedFile(null);

    setMessages(prev => [...prev, { role: 'user', content: userText, file: fileToSend || undefined }]);
    setLoading(true);
    setTimeout(scrollToBottom, 100);

    try {
      const response = await fetch('/api/gemini', {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt: userText })
      });
      const rawResponse = await response.text();
      let data: any = {};
      try {
        data = rawResponse ? JSON.parse(rawResponse) : {};
      } catch {
        throw new Error('Server AI mengirim balasan yang tidak valid. Periksa koneksi endpoint /api/gemini.');
      }
      if (!response.ok) {
        throw new Error(data.error || 'Gagal memanggil Asisten AI.');
      }
      if (typeof data.text !== 'string' || !data.text.trim()) {
        throw new Error(data.error || 'Server AI belum mengirim jawaban. Periksa Google Apps Script.');
      }
      setMessages(prev => [...prev, { role: 'assistant', content: data.text }]);
    } catch (err: any) {
      Swal.fire('Error AI', err.message || 'Terjadi kesalahan.', 'error');
      setMessages(prev => [...prev, { role: 'assistant', content: 'Maaf, terjadi kesalahan saat memproses permintaan ke Asisten AI.' }]);
    } finally {
      setLoading(false);
      setTimeout(scrollToBottom, 100);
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

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setPrompt(prev => prev + text);
    } catch (err) {
      Swal.fire('Info', 'Gagal menempel dari clipboard. Pastikan izin browser diaktifkan.', 'info');
    }
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setAttachedFile({
        name: file.name,
        type: file.type,
        url: URL.createObjectURL(file)
      });
    }
  };

  const handleToggleMic = () => {
    if (!('webkitSpeechRecognition' in window) && !('SpeechRecognition' in window)) {
      Swal.fire('Info', 'Fitur suara (Mic) tidak didukung di browser ini.', 'warning');
      return;
    }
    try {
      const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
      const recognition = new SpeechRecognition();
      recognition.lang = 'id-ID';
      recognition.interimResults = false;
      
      if (isRecording) {
        setIsRecording(false);
        recognition.stop();
        return;
      }

      setIsRecording(true);
      recognition.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setPrompt(prev => prev + ' ' + transcript);
        setIsRecording(false);
      };
      recognition.onerror = () => {
        setIsRecording(false);
      };
      recognition.onend = () => {
        setIsRecording(false);
      };
      recognition.start();
    } catch (err) {
      setIsRecording(false);
      Swal.fire('Info', 'Mikrofon tidak dapat diakses.', 'info');
    }
  };

  const handleLike = (index: number) => {
    setMessages(prev => prev.map((msg, i) => i === index ? { ...msg, liked: !msg.liked, disliked: false } : msg));
  };

  const handleDislike = (index: number) => {
    setMessages(prev => prev.map((msg, i) => i === index ? { ...msg, disliked: !msg.disliked, liked: false } : msg));
  };

  const handleShare = async (content: string) => {
    if (navigator.share) {
      try {
        await navigator.share({ title: 'Asisten AI PKBM Darul Hikam', text: content });
      } catch (err) {
        // cancelled
      }
    } else {
      navigator.clipboard.writeText(content);
      Swal.fire('Berhasil', 'Teks disalin untuk dibagikan.', 'success');
    }
  };

  const handleStartEdit = (index: number, content: string) => {
    setEditingIndex(index);
    setEditContent(content);
  };

  const handleSaveEdit = (index: number) => {
    setMessages(prev => prev.map((msg, i) => i === index ? { ...msg, content: editContent } : msg));
    setEditingIndex(null);
  };

  return (
    <div className="p-3 sm:p-8 space-y-4 bg-slate-950 min-h-screen text-white flex flex-col h-[calc(100vh-0px)]">
      {/* Header */}
      <div className="bg-slate-900/85 border border-slate-800 rounded-2xl sm:rounded-3xl p-4 sm:p-6 shadow-xl flex-shrink-0">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-emerald-600 to-teal-500 flex items-center justify-center shadow-lg shadow-emerald-600/30">
              <Bot className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-bold flex items-center gap-2">
                Asisten AI ChatGPT & Gemini <Sparkles className="w-4 h-4 text-emerald-400" />
              </h1>
              <p className="text-slate-400 text-xs sm:text-sm">PKBM Darul Hikam — Asisten Cerdas Guru & Tenaga Kependidikan</p>
            </div>
          </div>
        </div>

        {/* Quick templates */}
        <div className="flex flex-wrap gap-2 mt-4 overflow-x-auto pb-1 custom-scrollbar">
          <button
            onClick={() => handleQuickTemplate("Buatkan Modul Ajar Kurikulum Merdeka mata pelajaran Matematika Kelas 10.")}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-emerald-600/20 text-xs font-medium text-slate-300 border border-slate-700 transition whitespace-nowrap"
          >
            ✨ Modul Ajar Matematika
          </button>
          <button
            onClick={() => handleQuickTemplate("Buatkan 5 soal pilihan ganda HOTS Bahasa Indonesia.")}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-emerald-600/20 text-xs font-medium text-slate-300 border border-slate-700 transition whitespace-nowrap"
          >
            📝 Soal Ujian HOTS
          </button>
          <button
            onClick={() => handleQuickTemplate("Ide metode pembelajaran interaktif untuk siswa Paket C.")}
            className="px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-emerald-600/20 text-xs font-medium text-slate-300 border border-slate-700 transition whitespace-nowrap"
          >
            💡 Metode Pembelajaran
          </button>
        </div>
      </div>

      {/* Chat Box */}
      <div className="flex-1 bg-slate-900/80 border border-slate-800 rounded-2xl sm:rounded-3xl p-3 sm:p-6 shadow-xl flex flex-col overflow-hidden">
        <div className="flex-1 overflow-y-auto space-y-4 pr-1 sm:pr-2 custom-scrollbar">
          {messages.map((msg, idx) => (
            <div key={idx} className={`flex items-start gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''}`}>
              <div className={`w-8 h-8 sm:w-10 sm:h-10 rounded-2xl flex items-center justify-center flex-shrink-0 ${
                msg.role === 'user' ? 'bg-indigo-600 text-white shadow-md' : 'bg-emerald-600 text-white shadow-md'
              }`}>
                {msg.role === 'user' ? <User className="w-4 h-4 sm:w-5 sm:h-5" /> : <Bot className="w-4 h-4 sm:w-5 sm:h-5" />}
              </div>

              <div className={`max-w-[85%] sm:max-w-[80%] rounded-2xl p-3.5 sm:p-4 text-sm leading-relaxed relative group ${
                msg.role === 'user' 
                  ? 'bg-indigo-600 text-white rounded-tr-none' 
                  : 'bg-slate-800/95 text-slate-200 border border-slate-700/60 rounded-tl-none shadow-md'
              }`}>
                {msg.file && (
                  <div className="mb-2 p-2 bg-black/20 rounded-xl flex items-center gap-2 text-xs">
                    <FileText className="w-4 h-4 text-emerald-400" />
                    <span className="truncate">{msg.file.name}</span>
                  </div>
                )}

                {editingIndex === idx ? (
                  <div className="space-y-2">
                    <textarea
                      value={editContent}
                      onChange={(e) => setEditContent(e.target.value)}
                      className="w-full bg-slate-900 text-white p-2 rounded-xl text-sm border border-slate-700"
                      rows={2}
                    />
                    <div className="flex justify-end gap-2">
                      <button onClick={() => setEditingIndex(null)} className="px-2.5 py-1 text-xs bg-slate-700 rounded-lg">Batal</button>
                      <button onClick={() => handleSaveEdit(idx)} className="px-2.5 py-1 text-xs bg-emerald-600 rounded-lg">Simpan</button>
                    </div>
                  </div>
                ) : (
                  <div className="whitespace-pre-wrap">{msg.content}</div>
                )}

                {/* Message action toolbar */}
                <div className={`flex items-center gap-1.5 mt-2 pt-2 border-t ${msg.role === 'user' ? 'border-indigo-500/40 justify-end' : 'border-slate-700/60 justify-start'}`}>
                  <button
                    onClick={() => copyToClipboard(msg.content, idx)}
                    className="p-1 rounded-lg hover:bg-white/10 text-slate-300 transition"
                    title="Salin (Copy)"
                  >
                    {copiedIndex === idx ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  </button>

                  <button
                    onClick={() => handleShare(msg.content)}
                    className="p-1 rounded-lg hover:bg-white/10 text-slate-300 transition"
                    title="Bagikan (Share)"
                  >
                    <Share2 className="w-3.5 h-3.5" />
                  </button>

                  {msg.role === 'user' && (
                    <button
                      onClick={() => handleStartEdit(idx, msg.content)}
                      className="p-1 rounded-lg hover:bg-white/10 text-slate-300 transition"
                      title="Edit Pesan"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                    </button>
                  )}

                  {msg.role === 'assistant' && (
                    <>
                      <button
                        onClick={() => handleLike(idx)}
                        className={`p-1 rounded-lg hover:bg-white/10 transition ${msg.liked ? 'text-emerald-400' : 'text-slate-300'}`}
                        title="Suka (Like)"
                      >
                        <ThumbsUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDislike(idx)}
                        className={`p-1 rounded-lg hover:bg-white/10 transition ${msg.disliked ? 'text-red-400' : 'text-slate-300'}`}
                        title="Tidak Suka (Dislike)"
                      >
                        <ThumbsDown className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}

          {loading && (
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 sm:w-10 sm:h-10 rounded-2xl bg-emerald-600 text-white flex items-center justify-center">
                <Bot className="w-4 h-4 sm:w-5 sm:h-5 animate-pulse" />
              </div>
              <div className="bg-slate-800/90 text-slate-400 border border-slate-700/60 rounded-2xl rounded-tl-none p-4 text-sm italic">
                Asisten AI ChatGPT & Gemini sedang menyusun jawaban...
              </div>
            </div>
          )}
          <div ref={messagesEndRef} />
        </div>

        {/* Attached file preview */}
        {attachedFile && (
          <div className="mt-2 p-2 bg-slate-800 border border-slate-700 rounded-xl flex items-center justify-between text-xs">
            <div className="flex items-center gap-2 truncate">
              <FileText className="w-4 h-4 text-emerald-400 flex-shrink-0" />
              <span className="truncate">{attachedFile.name}</span>
            </div>
            <button onClick={() => setAttachedFile(null)} className="text-slate-400 hover:text-white">
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* Input bar - firmly visible on mobile */}
        <form onSubmit={handleSend} className="mt-3 pt-3 border-t border-slate-800 flex flex-col sm:flex-row gap-2">
          <div className="flex-1 flex items-center gap-1.5 bg-slate-800 border border-slate-700 rounded-2xl px-3 py-2 shadow-inner">
            {/* Hidden file inputs */}
            <input 
              type="file" 
              ref={fileInputRef} 
              onChange={handleFileUpload} 
              className="hidden" 
              accept=".pdf,.doc,.docx,.txt,image/*" 
            />
            <input 
              type="file" 
              ref={cameraInputRef} 
              onChange={handleFileUpload} 
              className="hidden" 
              accept="image/*" 
              capture="environment" 
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-700 transition"
              title="Unggah File"
            >
              <Paperclip className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={() => cameraInputRef.current?.click()}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-700 transition"
              title="Kamera"
            >
              <Camera className="w-5 h-5" />
            </button>

            <button
              type="button"
              onClick={handleToggleMic}
              className={`p-2 rounded-xl transition ${isRecording ? 'bg-red-600 text-white animate-pulse' : 'text-slate-400 hover:text-white hover:bg-slate-700'}`}
              title="Mikrofon (Suara)"
            >
              {isRecording ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={handlePaste}
              className="p-2 rounded-xl text-slate-400 hover:text-white hover:bg-slate-700 transition hidden sm:flex"
              title="Tempel (Paste)"
            >
              <Clipboard className="w-5 h-5" />
            </button>

            <input
              type="text"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              placeholder="Kirim pesan ke Asisten AI..."
              disabled={loading}
              className="flex-1 bg-transparent border-none text-sm text-white focus:outline-none placeholder-slate-400 py-1"
            />
          </div>

          <button
            type="submit"
            disabled={loading || (!prompt.trim() && !attachedFile)}
            className="bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 font-semibold px-5 py-3 rounded-2xl transition shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-2 text-sm disabled:opacity-50 flex-shrink-0"
          >
            <Send className="w-4 h-4" /> <span>KIRIM</span>
          </button>
        </form>
      </div>
    </div>
  );
};
