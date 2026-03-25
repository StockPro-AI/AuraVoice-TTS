import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Modality } from '@google/genai';
import path from 'path';

const app = express();
app.use(express.json({ limit: '50mb' }));

const PORT = 3000;

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

app.post('/api/tts', async (req, res) => {
  try {
    const { text, voiceName, preset, isSSML } = req.body;

    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }

    let promptText = text;
    if (isSSML) {
      promptText = `Read the following SSML text, applying the appropriate pauses, emphasis, and pronunciation as indicated by the tags:\n\n${text}`;
    } else if (preset && preset !== 'none') {
      promptText = `Read the following text in a ${preset} tone:\n\n${text}`;
    }

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash-preview-tts",
      contents: [{ parts: [{ text: promptText }] }],
      config: {
        responseModalities: [Modality.AUDIO],
        speechConfig: {
            voiceConfig: {
              prebuiltVoiceConfig: { voiceName: voiceName || 'Kore' },
            },
        },
      },
    });

    const base64Audio = response.candidates?.[0]?.content?.parts?.[0]?.inlineData?.data;
    if (base64Audio) {
      res.json({ audio: base64Audio });
    } else {
      res.status(500).json({ error: 'No audio generated' });
    }
  } catch (error: any) {
    console.error('TTS Error:', error);
    res.status(500).json({ error: error.message || 'Failed to generate speech' });
  }
});

app.post('/api/optimize', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ error: 'Text is required' });
    }
    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: text,
      config: {
        systemInstruction: "You are a non-destructive text optimizer for TTS. Your ONLY job is to remove or clean characters that negatively affect speech output (like markdown, special symbols, repeated punctuation). DO NOT change the semantic content, wording, sentence structure, or language. DO NOT paraphrase. Return ONLY the cleaned text.",
      }
    });
    res.json({ text: response.text });
  } catch (error: any) {
    console.error('Optimize Error:', error);
    res.status(500).json({ error: error.message || 'Failed to optimize text' });
  }
});

async function startServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
