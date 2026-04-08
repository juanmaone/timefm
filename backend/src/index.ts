import express from 'express';
import redis from './redis.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Health check route (placeholder, will be moved to routes/ in Plan 1.2)
app.get('/health', async (req, res) => {
  try {
    const redisStatus = await redis.ping();
    res.json({
      status: 'ok',
      redis: redisStatus === 'PONG' ? 'ok' : 'error',
    });
  } catch (error) {
    res.status(500).json({
      status: 'error',
      redis: 'error',
      message: String(error),
    });
  }
});

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
