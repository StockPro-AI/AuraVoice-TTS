import express from 'express';
import { createServer as createViteServer } from 'vite';
import { GoogleGenAI, Modality } from '@google/genai';
import path from 'path';
import fs from 'fs/promises';
import { v4 as uuidv4 } from 'uuid';
import { prisma, getOrCreateDefaultUser } from './src/server/db';
import { connectRedis, redisClient } from './src/server/redis';

const app = express();
app.use(express.json({ limit: '50mb' }));

const PORT = 3000;
const UPLOADS_DIR = path.join(process.cwd(), 'uploads');

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

// Ensure uploads directory exists
async function ensureUploadsDir() {
  try {
    await fs.access(UPLOADS_DIR);
  } catch {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
  }
}

// Serve static audio files
app.use('/uploads', express.static(UPLOADS_DIR));

app.post('/api/tts', async (req, res) => {
  try {
    const { text, voiceName, preset, isSSML } = req.body;

    if (!text) {
      return res.status(400).json({ 
        error: { 
          code: 'VALIDATION_ERROR', 
          message: 'Text ist erforderlich.', 
          action: 'Bitte geben Sie einen Text in das Textfeld ein.' 
        } 
      });
    }

    const user = await getOrCreateDefaultUser();

    // Create VoiceConfig
    const voiceConfig = await prisma.voiceConfig.create({
      data: {
        language: 'de-DE', // Defaulting to German as per UI
        voiceName: voiceName || 'Kore',
        speed: 1.0,
        preset: preset || null,
        isSSML: isSSML || false,
      }
    });

    // Create TTS Request
    const ttsRequest = await prisma.ttsRequest.create({
      data: {
        userId: user.id,
        text: text,
        voiceConfigId: voiceConfig.id,
        status: 'PENDING',
      }
    });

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
      // Save audio to disk
      const fileName = `${uuidv4()}.wav`;
      const filePath = path.join(UPLOADS_DIR, fileName);
      const audioBuffer = Buffer.from(base64Audio, 'base64');
      await fs.writeFile(filePath, audioBuffer);

      // Create AudioFile record
      const audioFile = await prisma.audioFile.create({
        data: {
          filePath: `/uploads/${fileName}`,
          fileSize: audioBuffer.length,
          mimeType: 'audio/wav',
        }
      });

      // Update TTS Request
      await prisma.ttsRequest.update({
        where: { id: ttsRequest.id },
        data: {
          status: 'COMPLETED',
          audioFileId: audioFile.id,
        }
      });

      // Update Cost
      const chars = text.length;
      const costPer1M = 15.00;
      const estimatedCost = (chars / 1000000) * costPer1M;

      let usage = await prisma.usageCost.findFirst({ where: { userId: user.id } });
      if (usage) {
        await prisma.usageCost.update({
          where: { id: usage.id },
          data: {
            charactersUsed: usage.charactersUsed + chars,
            requestCount: usage.requestCount + 1,
            estimatedCost: usage.estimatedCost + estimatedCost,
          }
        });
      } else {
        await prisma.usageCost.create({
          data: {
            userId: user.id,
            charactersUsed: chars,
            requestCount: 1,
            estimatedCost: estimatedCost,
          }
        });
      }
      
      // Invalidate cache
      if (redisClient.isReady) {
        await redisClient.del(`history:${user.id}`);
      }

      res.json({ audioUrl: `/uploads/${fileName}`, id: ttsRequest.id });
    } else {
      await prisma.ttsRequest.update({
        where: { id: ttsRequest.id },
        data: { status: 'FAILED' }
      });
      res.status(500).json({ 
        error: { 
          code: 'TTS_GENERATION_ERROR', 
          message: 'Die KI hat kein Audio generiert.', 
          action: 'Bitte versuchen Sie es mit einem anderen Text oder einer anderen Stimme erneut.' 
        } 
      });
    }
  } catch (error: any) {
    console.error('TTS Error:', error);
    
    // Log error to DB
    try {
      await prisma.errorLog.create({
        data: {
          code: 'API_ERROR',
          message: error.message || 'Unknown error',
          stack: error.stack,
        }
      });
    } catch (e) {
      console.error('Failed to log error to DB', e);
    }

    res.status(500).json({ 
      error: { 
        code: 'API_ERROR', 
        message: error.message || 'Fehler bei der Kommunikation mit der Gemini API.', 
        action: 'Überprüfen Sie Ihren API-Schlüssel und Ihr Kontingent (Quota).' 
      } 
    });
  }
});

app.post('/api/optimize', async (req, res) => {
  try {
    const { text } = req.body;
    if (!text) {
      return res.status(400).json({ 
        error: { 
          code: 'VALIDATION_ERROR', 
          message: 'Text ist erforderlich.', 
          action: 'Bitte geben Sie einen Text ein, bevor Sie optimieren.' 
        } 
      });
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
    res.status(500).json({ 
      error: { 
        code: 'OPTIMIZATION_ERROR', 
        message: error.message || 'Fehler bei der Textoptimierung.', 
        action: 'Versuchen Sie es später erneut oder überprüfen Sie Ihre API-Verbindung.' 
      } 
    });
  }
});

app.get('/api/history', async (req, res) => {
  try {
    const user = await getOrCreateDefaultUser();
    
    // Try cache first
    if (redisClient.isReady) {
      const cached = await redisClient.get(`history:${user.id}`);
      if (cached) {
        return res.json(JSON.parse(cached));
      }
    }

    const history = await prisma.ttsRequest.findMany({
      where: { userId: user.id, status: 'COMPLETED' },
      include: {
        audioFile: true,
        voiceConfig: true,
      },
      orderBy: { createdAt: 'desc' },
      take: 50,
    });

    const formattedHistory = history.map(h => ({
      id: h.id,
      text: h.text,
      audioUrl: h.audioFile?.filePath,
      date: h.createdAt.getTime(),
      preset: h.voiceConfig.preset || 'none',
      voiceName: h.voiceConfig.voiceName,
      isSSML: h.voiceConfig.isSSML,
    }));

    if (redisClient.isReady) {
      await redisClient.setEx(`history:${user.id}`, 60, JSON.stringify(formattedHistory)); // Cache for 60s
    }

    res.json(formattedHistory);
  } catch (error: any) {
    console.error('History Error:', error);
    res.status(500).json({ error: 'Failed to fetch history' });
  }
});

app.delete('/api/history/:id', async (req, res) => {
  try {
    const { id } = req.params;
    
    const request = await prisma.ttsRequest.findUnique({
      where: { id },
      include: { audioFile: true }
    });

    if (request) {
      await prisma.ttsRequest.delete({ where: { id } });
      if (request.audioFile) {
        await prisma.audioFile.delete({ where: { id: request.audioFile.id } });
        try {
          const fileName = path.basename(request.audioFile.filePath);
          await fs.unlink(path.join(UPLOADS_DIR, fileName));
        } catch (e) {
          console.warn('Could not delete audio file from disk', e);
        }
      }
      
      if (redisClient.isReady) {
        await redisClient.del(`history:${request.userId}`); // Invalidate cache
      }
    }
    res.json({ success: true });
  } catch (error: any) {
    console.error('Delete History Error:', error);
    res.status(500).json({ error: 'Failed to delete history item' });
  }
});

app.get('/api/costs', async (req, res) => {
  try {
    const user = await getOrCreateDefaultUser();
    const usage = await prisma.usageCost.findFirst({ where: { userId: user.id } });
    
    if (usage) {
      res.json({ chars: usage.charactersUsed, requests: usage.requestCount, estimatedCost: usage.estimatedCost });
    } else {
      res.json({ chars: 0, requests: 0, estimatedCost: 0 });
    }
  } catch (error: any) {
    console.error('Cost Error:', error);
    res.status(500).json({ error: 'Failed to fetch costs' });
  }
});

async function startServer() {
  await ensureUploadsDir();
  await connectRedis();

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
