import express from 'express';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

const PORT = process.env.PORT || 3000;

// Gemini AI API endpoint with Apps Script integration and SDK fallback
app.post('/api/gemini', async (req, res) => {
  try {
    const { prompt } = req.body;
    const appsScriptUrl = "https://script.google.com/macros/s/AKfycbyPEvodsHB2gaWcLNftnM4vqDfYF0JPKdbPYWMNAe_gmWr3NOtkJhn1g3KiJIYadgTDoQ/exec";
    
    // 1. Try calling the user's Google Apps Script endpoint
    try {
      const resp = await fetch(appsScriptUrl, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ prompt })
      });
      const textData = await resp.text();
      try {
        const jsonData = JSON.parse(textData);
        if (jsonData && (jsonData.text || jsonData.response || jsonData.result || jsonData.content)) {
          return res.json({ text: jsonData.text || jsonData.response || jsonData.result || jsonData.content });
        }
      } catch {
        if (textData && !textData.includes('<!DOCTYPE html>')) {
          return res.json({ text: textData });
        }
      }
    } catch (e) {
      console.warn('Apps Script endpoint warning:', e);
    }

    // 2. Fallback to server GEMINI_API_KEY with @google/genai SDK
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      return res.status(500).json({ error: 'Endpoint Apps Script dan GEMINI_API_KEY tidak tersedia.' });
    }
    const ai = new GoogleGenAI({ apiKey });
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        systemInstruction: 'Anda adalah Asisten AI profesional untuk Guru dan Tenaga Kependidikan di Indonesia (Kurikulum Merdeka / K-13). Berikan jawaban yang terstruktur, edukatif, dan profesional.',
      },
    });
    res.json({ text: response.text });
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    res.status(500).json({ error: error.message || 'Terjadi kesalahan saat memanggil Asisten AI.' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distPath, 'index.html'));
    });
  }

  app.listen(Number(PORT), '0.0.0.0', () => {
    console.log(`Server berjalan di http://0.0.0.0:${PORT}`);
  });
}

startServer();
