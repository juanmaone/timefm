import express from 'express';
import redis from './redis.js';
import healthRoutes from './routes/health.js';
import { startPredictionJobSchedule } from './jobs/predictionJob.js';
import marketStatusRoutes from './routes/marketStatus.js';
import priceHistoryRoutes from './routes/priceHistory.js';

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(express.json());

// Start prediction job scheduler (runs immediately, then every hour)
console.log('Starting prediction job scheduler...');
startPredictionJobSchedule();

// Routes
app.use('/', healthRoutes);
app.use('/api', marketStatusRoutes);
app.use('/api', priceHistoryRoutes);

// Start server
app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
