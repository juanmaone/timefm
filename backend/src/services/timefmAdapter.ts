// Types for prediction
export interface Prediction {
  trend: 'up' | 'down';
  confidence: number;
  horizon_hours: number;
}

/**
 * Analyzes price trend based on recent price history.
 * Mock implementation that calculates percentage variation and generates prediction.
 *
 * @param prices - Array of recent prices (at least 2 values required)
 * @returns Prediction object with trend, confidence, and horizon_hours
 */
export function analyzePriceTrend(prices: number[]): Prediction {
  // Validate input
  if (!prices || prices.length < 2) {
    throw new Error('analyzePriceTrend requires at least 2 price points');
  }

  // Calculate percentage variation
  const lastPrice = prices[prices.length - 1];
  const prevPrice = prices[prices.length - 2];

  if (prevPrice <= 0) {
    throw new Error('Invalid price value for variation calculation');
  }

  const variationPercent = ((lastPrice - prevPrice) / prevPrice) * 100;

  console.log(`Price variation: ${variationPercent.toFixed(2)}% (from ${prevPrice} to ${lastPrice})`);

  let trend: 'up' | 'down';
  let confidence: number;

  // Apply mock prediction logic based on variation thresholds
  if (variationPercent > 0.5) {
    // Strong upward movement
    trend = 'up';
    confidence = 0.85;
    console.log(`Prediction: UP (variation ${variationPercent.toFixed(2)}% > 0.5%)`);
  } else if (variationPercent < -0.5) {
    // Strong downward movement
    trend = 'down';
    confidence = 0.85;
    console.log(`Prediction: DOWN (variation ${variationPercent.toFixed(2)}% < -0.5%)`);
  } else {
    // Weak movement - random trend with low confidence
    trend = Math.random() > 0.5 ? 'up' : 'down';
    confidence = 0.3;
    console.log(`Prediction: ${trend.toUpperCase()} (weak variation, random selection, confidence ${confidence})`);
  }

  return {
    trend,
    confidence,
    horizon_hours: 24,
  };
}

/**
 * Calculates prediction based on a single price update.
 * Convenience function that wraps analyzePriceTrend with recent price history.
 *
 * @param currentPrice - Current market price
 * @param previousPrice - Previous market price (e.g., from 1 hour ago)
 * @returns Prediction object
 */
export function generatePrediction(currentPrice: number, previousPrice: number): Prediction {
  return analyzePriceTrend([previousPrice, currentPrice]);
}
