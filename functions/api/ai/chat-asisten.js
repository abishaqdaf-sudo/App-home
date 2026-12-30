// Cloudflare Pages Function: POST /api/ai/chat-asisten -> Google Apps Script
const DEFAULT_URL =
  "https://script.google.com/macros/s/AKfycbyPEvodsHB2gaWcLNftnM4vqDfYF0JPKdbPYWMNAe_gmWr3NOtkJhn1g3KiJIYadgTDoQ/exec";

export async function onRequestPost({ request, env }) {
  try {
    const { message, context } = await request.json();
    if (!message) return Response.json({ status: "error", message: "Pesan kosong." }, { status: 400 });

    const prompt =
      "Anda adalah Asisten AI Pesantren Darul Hikam, asisten DINNIYAH DARUL HIKAM yang membantu mencari dan menyusun modul pembelajaran. Jika Anda tidak punya berkas modul resminya, katakan terus terang dan tawarkan menyusun draf; jangan mengarang judul atau tautan modul. Jawab dengan ramah, terstruktur, dan praktis.\n" +
      `Info guru/sekolah: ${JSON.stringify(context || {})}\n\nPertanyaan:\n${message}`;

    const res = await fetch(env.APPS_SCRIPT_URL || DEFAULT_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ prompt }),
    });
    const raw = await res.text();
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      throw new Error("Apps Script tidak mengembalikan JSON. Cek deployment dan akses 'Anyone'.");
    }
    if (!res.ok || data.status === "error" || !data.reply) {
      throw new Error(data.message || "Balasan Apps Script kosong.");
    }
    return Response.json({ status: "success", reply: data.reply });
  } catch (error) {
    return Response.json({ status: "error", message: error.message }, { status: 502 });
  }
}
