import { Worker, Job } from 'bullmq';
import { GoogleGenAI, Modality } from '@google/genai';
import { prisma } from './db';
import { connection } from './queue';
import { v4 as uuidv4 } from 'uuid';
import path from 'path';
import fs from 'fs/promises';

const UPLOADS_DIR = path.join(process.cwd(), 'uploads');
const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

async function ensureUploadsDir() {
  try {
    await fs.access(UPLOADS_DIR);
  } catch {
    await fs.mkdir(UPLOADS_DIR, { recursive: true });
  }
}

export const ttsWorker = new Worker('tts-generation', async (job: Job) => {
  const { ttsRequestId, text, voiceName, preset, isSSML, userId } = job.data;

  try {
    // Update status to PROCESSING
    await prisma.ttsRequest.update({
      where: { id: ttsRequestId },
      data: { status: 'PROCESSING', jobId: job.id, retryCount: job.attemptsMade }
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
    if (!base64Audio) {
      throw new Error('Die KI hat kein Audio generiert.');
    }

    await ensureUploadsDir();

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
      where: { id: ttsRequestId },
      data: {
        status: 'COMPLETED',
        audioFileId: audioFile.id,
      }
    });

    // Update Cost
    const chars = text.length;
    const costPer1M = 15.00;
    const estimatedCost = (chars / 1000000) * costPer1M;

    let usage = await prisma.usageCost.findFirst({ where: { userId } });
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
          userId,
          charactersUsed: chars,
          requestCount: 1,
          estimatedCost: estimatedCost,
        }
      });
    }

    // Invalidate cache
    try {
      const { redisClient } = await import('./redis');
      if (redisClient.isReady) {
        await redisClient.del(`history:${userId}`);
      }
    } catch (e) {
      console.error('Failed to invalidate cache', e);
    }

    return { audioUrl: `/uploads/${fileName}`, ttsRequestId };

  } catch (error: any) {
    console.error(`Job ${job.id} failed:`, error);
    
    // Log error to DB
    try {
      await prisma.errorLog.create({
        data: {
          code: 'WORKER_TTS_ERROR',
          message: error.message || 'Unknown error in worker',
          stack: error.stack,
        }
      });
    } catch (e) {
      console.error('Failed to log error to DB', e);
    }

    // Update status to FAILED
    await prisma.ttsRequest.update({
      where: { id: ttsRequestId },
      data: { 
        status: 'FAILED', 
        failureReason: error.message || 'Unbekannter Fehler bei der Generierung.',
        retryCount: job.attemptsMade + 1
      }
    });

    // Invalidate cache
    try {
      const { redisClient } = await import('./redis');
      if (redisClient.isReady) {
        await redisClient.del(`history:${userId}`);
      }
    } catch (e) {
      console.error('Failed to invalidate cache', e);
    }

    throw error; // Rethrow for BullMQ to handle retries
  }
}, { 
  connection,
  concurrency: 5 // Process up to 5 jobs concurrently
});

ttsWorker.on('completed', (job) => {
  console.log(`Job ${job.id} has completed!`);
});

ttsWorker.on('failed', (job, err) => {
  console.log(`Job ${job?.id} has failed with ${err.message}`);
});

ttsWorker.on('error', err => {
  console.error('Worker error:', err);
});

// Graceful shutdown
const shutdown = async () => {
  console.log('Shutting down worker...');
  await ttsWorker.close();
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

console.log('TTS Worker started and listening for jobs...');
