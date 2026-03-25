import { Queue } from 'bullmq';
import IORedis from 'ioredis';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

// Create a dedicated Redis connection for BullMQ
export const connection = new IORedis(redisUrl, {
  maxRetriesPerRequest: null,
  retryStrategy: (times) => {
    if (times > 3) {
      return null; // Stop retrying
    }
    return Math.min(times * 100, 1000);
  }
});

connection.on('error', (err) => {
  console.warn('BullMQ Redis Connection Error:', err.message);
});

export const ttsQueue = new Queue('tts-generation', { 
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: {
      type: 'exponential',
      delay: 2000,
    },
    removeOnComplete: true,
    removeOnFail: false, // Keep failed jobs for inspection
  }
});
