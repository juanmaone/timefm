/**
 * Seed script: populates Redis with 7000 synthetic ARS/USDT price points.
 * Each point is 1 minute apart, ending at "now".
 * Uses a realistic random walk with drift, volatility cycles, and mean reversion.
 *
 * Run: npx ts-node src/scripts/seedHistory.ts
 */
import redis from '../redis.js';
import { clearPriceHistory, pushPricePoint } from '../services/priceHistory.js';

const TOTAL_POINTS = 7000;
const INTERVAL_MS = 60_000; // 1 minute
const BASE_PRICE = 1_050; // starting ARS/USDT

/**
 * Generates TOTAL_POINTS synthetic prices using a geometric random walk
 * with drift, periodic volatility, and soft mean reversion.
 */
function generatePriceSeries(): { price: number; timestamp: string }[] {
  const now = Date.now();
  const series: { price: number; timestamp: string }[] = [];

  let price = BASE_PRICE;
  const drift = 0.00005; // slight upward drift per minute
  const baseVol = 0.0008; // base volatility per minute

  for (let i = TOTAL_POINTS - 1; i >= 0; i--) {
    const timestamp = new Date(now - i * INTERVAL_MS).toISOString();

    // Periodic volatility: higher during "trading hours" simulation
    const hourOfDay = new Date(now - i * INTERVAL_MS).getUTCHours();
    const volMultiplier = hourOfDay >= 12 && hourOfDay <= 20 ? 1.8 : 0.7;

    // Soft mean reversion toward BASE_PRICE
    const meanReversionForce = (BASE_PRICE - price) / BASE_PRICE * 0.002;

    // Random component (Box-Muller normal distribution approximation)
    const u1 = Math.random();
    const u2 = Math.random();
    const z = Math.sqrt(-2 * Math.log(u1 + 1e-9)) * Math.cos(2 * Math.PI * u2);

    const pctChange = drift + meanReversionForce + baseVol * volMultiplier * z;
    price = Math.max(price * (1 + pctChange), 100); // floor at 100

    series.push({ price: parseFloat(price.toFixed(2)), timestamp });
  }

  return series;
}

async function main(): Promise<void> {
  console.log(`Clearing existing history...`);
  await clearPriceHistory();

  console.log(`Generating ${TOTAL_POINTS} price points...`);
  const series = generatePriceSeries();

  console.log(`Seeding Redis (this may take a moment)...`);

  // Batch insert: push oldest first so the list ends up newest-first after all LPUSHes
  // We push in reverse (newest first) because LPUSH prepends
  for (let i = series.length - 1; i >= 0; i--) {
    await pushPricePoint(series[i].price, series[i].timestamp);
    if (i % 500 === 0) {
      console.log(`  Inserted ${series.length - i}/${series.length}...`);
    }
  }

  console.log(`Done. Seeded ${series.length} points.`);
  console.log(`First: ${series[0].timestamp} @ ${series[0].price}`);
  console.log(`Last:  ${series[series.length - 1].timestamp} @ ${series[series.length - 1].price}`);

  await redis.quit();
}

main().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
