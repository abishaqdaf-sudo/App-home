const APPS_SCRIPT_URL = "https://script.google.com/macros/s/AKfycbyPEvodsHB2gaWcLNftnM4vqDfYF0JPKdbPYWMNAe_gmWr3NOtkJhn1g3KiJIYadgTDoQ/exec";

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { "content-type": "application/json; charset=utf-8" }
  });
}

export async function onRequestPost({ request }) {
  try {
    let body;
    try {
      body = await request.json();
    } catch {
      return json({ error: "Permintaan tidak berisi JSON yang valid." }, 400);
    }

    const prompt = typeof body?.prompt === "string" ? body.prompt.trim() : "";
    if (!prompt) return json({ error: "Pesan masih kosong. Tulis pertanyaan terlebih dahulu." }, 400);

    const upstream = await fetch(APPS_SCRIPT_URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ prompt }),
      redirect: "follow"
    });

    const raw = await upstream.text();
    if (!upstream.ok) {
      return json({ error: `Google Apps Script mengembalikan HTTP ${upstream.status}. Periksa deployment dan akses Web App.` }, 502);
    }
    if (!raw || !raw.trim()) {
      return json({ error: "Google Apps Script mengirim balasan kosong. Periksa fungsi doPost dan layanan Gemini di Apps Script." }, 502);
    }

    let result;
    try {
      result = JSON.parse(raw);
    } catch {
      // Some Apps Script deployments return plain text instead of JSON.
      if (raw.trim().startsWith("<")) {
        return json({ error: "Google Apps Script mengirim halaman HTML, bukan jawaban AI. Pastikan Web App dapat diakses oleh siapa saja dan deployment sudah diperbarui." }, 502);
      }
      return json({ text: raw.trim() });
    }

    const answer = result?.text ?? result?.response ?? result?.result ??
      result?.content ?? result?.reply ?? result?.answer ?? result?.jawaban ??
      result?.output ?? result?.message;

    if (typeof answer === "string" && answer.trim()) {
      return json({ text: answer.trim() });
    }
    if (result?.error) {
      return json({ error: String(result.error) }, 502);
    }
    return json({ error: "Balasan Apps Script berupa JSON, tetapi kolom jawaban AI tidak ditemukan. Periksa format keluaran doPost." }, 502);
  } catch (error) {
    return json({ error: error?.message || "Gagal menghubungi Google Apps Script." }, 500);
  }
}
