import { createClient } from 'redis';

const redisUrl = process.env.REDIS_URL || 'redis://localhost:6379';

export const redisClient = createClient({ 
  url: redisUrl,
  socket: {
    reconnectStrategy: (retries) => {
      if (retries > 3) {
        return new Error('Max retries reached');
      }
      return Math.min(retries * 100, 1000);
    }
  }
});

redisClient.on('error', (err) => {
  console.warn('Redis Client Error (Fallback enabled):', err.message);
});

export const connectRedis = async () => {
  try {
    await redisClient.connect();
    console.log('Connected to Redis successfully.');
  } catch (error) {
    console.warn('Could not connect to Redis. Running without cache/queue.');
  }
};
