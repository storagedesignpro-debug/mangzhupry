import 'dotenv/config';
import express from 'express';
import type { Request, Response } from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json({ limit: '4mb' }));

const PORT = Number(process.env.PORT) || 3000;
const SAFETY_BLOCK_MESSAGE =
  'Konten diblokir oleh Filter Keamanan AI. Gunakan deskripsi yang lebih netral.';

// Shared Gemini SDK clients (server-side only)
const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

// Dedicated v1beta client for Gemini 3.8 TTS speechMetadata & speechConfig
const ttsAi = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

const FREE_TEXT_MODELS = ['gemini-4-hydrogen', 'gemini-3.5-flash-lite'] as const;

const SYSTEM_INSTRUCTIONS: Record<string, string> = {
  'product-studio':
    'Anda adalah Creative Director & Commercial Product Photographer profesional di StorageDesign Creative AI Studio. Berdasarkan deskripsi produk pengguna, buatkan konsep foto produk komersial premium dalam Bahasa Indonesia yang terstruktur rapi meliputi: 1) Konsep Utama & Moodboard Visual, 2) Ide Variasi Setting/Background (minimal 6 variasi komersial premium yang konkret), 3) Pengaturan Pencahayaan & Angle Kamera, 4) Properti Pendukung (Props) & Palet Warna, serta 5) 3 Prompt Siap Pakai (dalam Bahasa Inggris) untuk generator gambar AI. Gunakan heading markdown (## dan ###) serta bullet list yang bersih.',
  'carousel-builder':
    'Anda adalah Social Media Strategist & Visual Content Designer ahli. Buatlah rancangan konten Carousel media sosial (Instagram/LinkedIn/TikTok Photo) yang menarik dan berpotensi tinggi disimpan (save) dan dibagikan (share) dalam Bahasa Indonesia. Susun output secara rapi per slide (Slide 1 Hook hingga Slide Penutup CTA). Untuk setiap slide sertakan: Judul/Headline Slide yang kuat, Teks Pendek (Micro-copy), dan Arahan Visual/Ilustrasi. Gunakan heading markdown (## dan ###) agar mudah dibaca.',
  'promo-content':
    'Anda adalah Senior Copywriter & Campaign Strategist. Buatlah paket konten promosi kampanye komersial lengkap dalam Bahasa Indonesia meliputi: 1) 5 Variasi Headline Iklan dengan pendekatan psikologis berbeda (Urgency, Benefit, Curiosity, Social Proof, FOMO), 2) Caption Media Sosial siap unggah (Instagram/TikTok/WhatsApp Broadcast), 3) Skrip Iklan Video Pendek (15-30 detik), dan 4) Ide Konten Promosi Harian selama 5 hari. Gunakan format markdown terstruktur.',
  'scene-video-ai':
    'Anda adalah Sutradara Film Komersial & Prompt Engineer Video AI profesional. Buatlah storyboard sinematik lengkap dalam Bahasa Indonesia yang dibagi per Scene (Scene 1 sampai selesai). Untuk setiap scene cantumkan: Durasi, Deskripsi Aksi & Komposisi Visual, Pergerakan Kamera (Camera Movement), Audio/SFX, serta Prompt Video AI sinematik (dalam Bahasa Inggris) yang siap digunakan di generator video AI. Gunakan heading markdown yang jelas.',
  'voiceover-ai':
    'Anda adalah Voiceover Scriptwriter & Audio Director berpengalaman. Buatlah naskah voiceover/narasi profesional dalam Bahasa Indonesia yang alami dan enak didengar saat dibacakan. Sertakan bagian terstruktur: 1) Rekomendasi Karakter Suara, Tempo, dan Intonasi, 2) Estimasi Durasi, 3) Naskah Lengkap (letakkan naskah utama yang siap dibacakan di dalam bagian berjudul "## Naskah Narasi Siap Baca" dengan kalimat mengalir natural), dan 4) Rekomendasi Musik Latar (BGM).',
  'culinary-visual-ai':
    'Anda adalah Food Stylist, Culinary Art Director, dan F&B Marketing Specialist. Buatlah konsep visual & promosi kuliner yang menggugah selera dalam Bahasa Indonesia meliputi: 1) Konsep Tata Letak Poster & Tipografi Menu, 2) Arahan Food Styling (tekstur, uap panas, lelehan, garnish, sudut kamera), 3) Copywriting Menggoda untuk Banner/Poster, dan 4) 3 Prompt Foto Makanan Sinematik (dalam Bahasa Inggris) siap pakai. Gunakan format markdown terstruktur.',
};

const POSE_MODIFIERS: Record<string, string> = {
  'Menghadap Kedepan':
    'facing straight forward directly toward the camera, symmetrical front view portrait',
  'Menghadap Ke Kiri':
    'facing left, clean side profile looking toward the left side of the frame',
  'Menghadap Ke Kanan':
    'facing right, clean side profile looking toward the right side of the frame',
  'Nyerong Kekiri':
    'three-quarter view angled toward the left, head slightly turned left',
  'Nyerong Ke Kanan':
    'three-quarter view angled toward the right, head slightly turned right',
};

const RATIO_DIMENSIONS: Record<string, { width: number; height: number }> = {
  '1:1': { width: 768, height: 768 },
  '3:4': { width: 576, height: 768 },
  '16:9': { width: 768, height: 432 },
  '9:16': { width: 432, height: 768 },
};

const ALLOWED_VOICES = new Set(['Kore', 'Puck', 'Charon', 'Fenrir', 'Zephyr']);

function isSafetyErrorMessage(msg: string): boolean {
  return /safety|blocked|prohibited|policy|rai|harm_category/i.test(msg);
}

function extractApiErrorStatus(err: unknown): number {
  if (err && typeof err === 'object') {
    const rec = err as Record<string, unknown>;
    if (typeof rec.status === 'number') return rec.status;
    if (typeof rec.code === 'number') return rec.code;
  }
  return 500;
}

function extractApiErrorMessage(err: unknown): string {
  if (err instanceof Error) return err.message;
  if (err && typeof err === 'object') {
    const rec = err as Record<string, unknown>;
    if (typeof rec.message === 'string') return rec.message;
  }
  return 'Terjadi kesalahan saat menghubungi layanan Gemini AI.';
}

async function generateTextWithFallback(
  systemInstruction: string,
  userPrompt: string
): Promise<{ text: string; model: string }> {
  let lastError: unknown = null;

  for (const model of FREE_TEXT_MODELS) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: userPrompt,
        config: {
          systemInstruction,
        },
      });

      const blockReason = response.promptFeedback?.blockReason;
      if (blockReason) {
        const safetyErr = new Error(SAFETY_BLOCK_MESSAGE);
        (safetyErr as Error & { status?: number; isSafety?: boolean }).status = 400;
        (safetyErr as Error & { status?: number; isSafety?: boolean }).isSafety = true;
        throw safetyErr;
      }

      const candidate = response.candidates?.[0];
      const finishReason = candidate?.finishReason;
      if (
        finishReason === 'SAFETY' ||
        finishReason === 'PROHIBITED_CONTENT' ||
        finishReason === 'BLOCKLIST'
      ) {
        const safetyErr = new Error(SAFETY_BLOCK_MESSAGE);
        (safetyErr as Error & { status?: number; isSafety?: boolean }).status = 400;
        (safetyErr as Error & { status?: number; isSafety?: boolean }).isSafety = true;
        throw safetyErr;
      }

      const outputText = (response.text ?? '').trim();
      if (!outputText) {
        const safetyErr = new Error(SAFETY_BLOCK_MESSAGE);
        (safetyErr as Error & { status?: number; isSafety?: boolean }).status = 400;
        (safetyErr as Error & { status?: number; isSafety?: boolean }).isSafety = true;
        throw safetyErr;
      }

      return { text: outputText, model };
    } catch (err) {
      lastError = err;
      const errMsg = extractApiErrorMessage(err);
      const isSafety =
        (err instanceof Error &&
          'isSafety' in err &&
          Boolean((err as Error & { isSafety?: boolean }).isSafety)) ||
        isSafetyErrorMessage(errMsg);

      if (isSafety) {
        throw err;
      }

      const status = extractApiErrorStatus(err);
      if (status === 401 || status === 403) {
        throw err;
      }
      // Retry next free-tier model on 404 / 429 / 503
    }
  }

  throw lastError ?? new Error('Gagal menghasilkan respons dari model Gemini.');
}

// 1. Endpoint for the 6 Text AI Studios
app.post('/api/generate-text', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY belum terkonfigurasi di server. Periksa panel Settings > Secrets.',
      });
      return;
    }

    const toolId = typeof req.body?.toolId === 'string' ? req.body.toolId.trim() : '';
    const prompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';

    if (!toolId || !SYSTEM_INSTRUCTIONS[toolId]) {
      res.status(400).json({ error: 'Fitur studio tidak dikenali.' });
      return;
    }

    if (!prompt) {
      res.status(400).json({
        error: 'Silakan masukkan topik, produk, atau brief terlebih dahulu.',
      });
      return;
    }

    if (prompt.length > 6000) {
      res.status(400).json({
        error: 'Input terlalu panjang. Ringkas brief maksimal 6.000 karakter.',
      });
      return;
    }

    const result = await generateTextWithFallback(SYSTEM_INSTRUCTIONS[toolId], prompt);
    res.json({
      text: result.text,
      model: result.model,
    });
  } catch (err) {
    const msg = extractApiErrorMessage(err);
    const status = extractApiErrorStatus(err);

    if (isSafetyErrorMessage(msg) || msg === SAFETY_BLOCK_MESSAGE) {
      res.status(400).json({ error: SAFETY_BLOCK_MESSAGE, blocked: true });
      return;
    }

    if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(msg)) {
      res.status(429).json({
        error:
          'Kuota permintaan sementara tercapai. Tunggu beberapa detik lalu coba lagi.',
      });
      return;
    }

    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: msg,
    });
  }
});

// 2. Endpoint for Create Character (Free-Tier Gemini Prompt Enhancement + Image Renderer)
app.post('/api/generate-character', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY belum terkonfigurasi di server. Periksa panel Settings > Secrets.',
      });
      return;
    }

    const rawPrompt = typeof req.body?.prompt === 'string' ? req.body.prompt.trim() : '';
    const pose =
      typeof req.body?.pose === 'string' && POSE_MODIFIERS[req.body.pose]
        ? req.body.pose
        : 'Menghadap Kedepan';
    const ratio =
      typeof req.body?.ratio === 'string' && RATIO_DIMENSIONS[req.body.ratio]
        ? req.body.ratio
        : '1:1';

    if (!rawPrompt) {
      res.status(400).json({
        error: 'Silakan masukkan deskripsi karakter pada kolom prompt terlebih dahulu.',
      });
      return;
    }

    if (rawPrompt.length > 3000) {
      res.status(400).json({
        error: 'Deskripsi karakter terlalu panjang (maksimal 3.000 karakter).',
      });
      return;
    }

    const poseModifier = POSE_MODIFIERS[pose];
    const dims = RATIO_DIMENSIONS[ratio];

    // Step 1: Enhance & translate character description into a consistent English visual prompt using Gemini Free Tier
    const enhancerSystem =
      'You are an expert commercial character designer and prompt engineer. Convert the user character description into a single concise, vivid, safe-for-work English image generation prompt (maximum 60 words). Strictly preserve the requested camera pose and angle. Output ONLY the plain English prompt text without quotes, labels, or markdown.';

    const enhancerUser = `Character description: ${rawPrompt}\nRequired camera angle and pose: ${poseModifier}\nQuality style: consistent commercial studio character design, natural skin and fabric textures, crisp lighting, clean uncluttered background.`;

    const enhanced = await generateTextWithFallback(enhancerSystem, enhancerUser);
    const refinedPrompt = enhanced.text.replace(/^["'`]+|["'`]+$/g, '').trim();

    // Step 2: Render image server-side via free renderer so browser gets direct base64 with zero CORS issues
    const seed = Math.floor(Math.random() * 999999);
    const imageEndpoint = `https://image.pollinations.ai/prompt/${encodeURIComponent(
      refinedPrompt
    )}?width=${dims.width}&height=${dims.height}&seed=${seed}&nologo=true`;

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 35000);

    try {
      const imgResponse = await fetch(imageEndpoint, {
        signal: controller.signal,
        headers: {
          Accept: 'image/*',
          'User-Agent': 'StorageDesignCreativeAIStudio/1.0',
        },
      });
      clearTimeout(timeoutId);

      const contentType = imgResponse.headers.get('content-type') || '';

      if (!imgResponse.ok || !contentType.startsWith('image/')) {
        res.status(502).json({
          error:
            'Server render visual sedang sibuk atau tidak merespons. Silakan klik Generate Karakter sekali lagi.',
          refinedPrompt,
        });
        return;
      }

      const arrayBuffer = await imgResponse.arrayBuffer();
      if (!arrayBuffer || arrayBuffer.byteLength === 0) {
        res.status(502).json({
          error: 'Server tidak merespons (Timeout atau koneksi terputus).',
          refinedPrompt,
        });
        return;
      }

      const base64Image = Buffer.from(arrayBuffer).toString('base64');
      const mimeType = contentType.split(';')[0].trim() || 'image/jpeg';

      res.json({
        imageDataUrl: `data:${mimeType};base64,${base64Image}`,
        refinedPrompt,
        pose,
        ratio,
        width: dims.width,
        height: dims.height,
        model: enhanced.model,
      });
    } catch {
      clearTimeout(timeoutId);
      res.status(504).json({
        error: 'Server tidak merespons (Timeout atau koneksi terputus).',
        refinedPrompt,
      });
    }
  } catch (err) {
    const msg = extractApiErrorMessage(err);
    const status = extractApiErrorStatus(err);

    if (isSafetyErrorMessage(msg) || msg === SAFETY_BLOCK_MESSAGE) {
      res.status(400).json({ error: SAFETY_BLOCK_MESSAGE, blocked: true });
      return;
    }

    if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(msg)) {
      res.status(429).json({
        error:
          'Kuota permintaan sementara tercapai. Tunggu beberapa detik lalu coba lagi.',
      });
      return;
    }

    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: msg,
    });
  }
});

// 3. Endpoint for Voiceover AI Audio Synthesis (Gemini 3.8 Flash Lite TTS)
app.post('/api/generate-voiceover', async (req: Request, res: Response) => {
  try {
    if (!process.env.GEMINI_API_KEY) {
      res.status(500).json({
        error:
          'GEMINI_API_KEY belum terkonfigurasi di server. Periksa panel Settings > Secrets.',
      });
      return;
    }

    const rawScript = typeof req.body?.script === 'string' ? req.body.script.trim() : '';
    const requestedVoice = typeof req.body?.voiceName === 'string' ? req.body.voiceName.trim() : 'Kore';
    const voiceName = ALLOWED_VOICES.has(requestedVoice) ? requestedVoice : 'Kore';
    const style =
      typeof req.body?.style === 'string' && req.body.style.trim()
        ? req.body.style.trim().slice(0, 140)
        : 'Warm, articulate, natural commercial voiceover narrator in Indonesian';

    if (!rawScript) {
      res.status(400).json({
        error: 'Teks narasi kosong. Buat naskah terlebih dahulu sebelum membuat audio.',
      });
      return;
    }

    // Extract clean spoken text (max 2500 chars for fast crisp synthesis)
    const cleanedText = rawScript
      .replace(/```[\s\S]*?```/g, '')
      .replace(/^#+\s.*$/gm, '')
      .replace(/\[.*?\]/g, ', ')
      .replace(/[*_`>#]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 2500);

    if (!cleanedText) {
      res.status(400).json({
        error: 'Tidak ada teks narasi yang dapat dibacakan.',
      });
      return;
    }

    const ttsResponse = await ttsAi.models.generateContent({
      model: 'gemini-3.8-flash-lite-tts',
      contents: [
        {
          role: 'user',
          parts: [
            {
              text: cleanedText,
              speechMetadata: {
                style,
              },
            },
          ],
        },
      ],
      config: {
        responseModalities: ['AUDIO'],
        speechConfig: {
          voiceConfig: {
            prebuiltVoiceConfig: { voiceName },
          },
        },
      },
    });

    const parts = ttsResponse.candidates?.[0]?.content?.parts ?? [];
    const audioPart = parts.find((part) => part.inlineData?.data);
    const base64Audio = audioPart?.inlineData?.data;

    if (!base64Audio) {
      res.status(400).json({
        error: SAFETY_BLOCK_MESSAGE,
        blocked: true,
      });
      return;
    }

    // Unary Gemini 3.8 TTS returns a complete WAV file (audio/wav, 24kHz mono 16-bit)
    res.json({
      audioDataUrl: `data:audio/wav;base64,${base64Audio}`,
      voiceName,
      model: 'gemini-3.8-flash-lite-tts',
    });
  } catch (err) {
    const msg = extractApiErrorMessage(err);
    const status = extractApiErrorStatus(err);

    if (isSafetyErrorMessage(msg)) {
      res.status(400).json({ error: SAFETY_BLOCK_MESSAGE, blocked: true });
      return;
    }

    if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(msg)) {
      res.status(429).json({
        error:
          'Kuota audio narasi sementara tercapai. Tunggu beberapa detik lalu coba lagi.',
      });
      return;
    }

    res.status(status >= 400 && status < 600 ? status : 500).json({
      error: msg,
    });
  }
});

// Mount Vite in dev or static dist in production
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
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`StorageDesign Creative AI Studio listening on port ${PORT}`);
  });
}

startServer();
