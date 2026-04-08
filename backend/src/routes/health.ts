import express from 'express';
import redis from '../redis.js';

const router = express.Router();

router.get('/health', async (req, res) => {
  try {
    // Verify Redis is accessible by sending PING command
    const redisResponse = await redis.ping();

    res.json({
      status: 'ok',
      redis: redisResponse === 'PONG' ? 'ok' : 'error',
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    res.status(503).json({
      status: 'error',
      redis: 'error',
      error: error instanceof Error ? error.message : 'Unknown error',
      timestamp: new Date().toISOString(),
    });
  }
});

export default router;
