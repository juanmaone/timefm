import axios from 'axios';
import redis from '../redis.js';

// Types
interface CryptoMktTickerData {
  last: string;
  ask: string;
  bid: string;
  symbol: string;
}

interface CryptoMktResponse {
  [symbol: string]: CryptoMktTickerData;
}

interface BinanceP2PAdv {
  price: string;
  asset: string;
}

interface BinanceP2PItem {
  adv: BinanceP2PAdv;
}

interface BinanceP2PResponse {
  data: BinanceP2PItem[];
}

export interface MarketPriceError extends Error {
  cryptomktError: string;
  binanceError: string;
}

// Constants
const CRYPTOMKT_API = 'https://api.exchange.cryptomkt.com/api/3/public/ticker/USDTARS';
const BINANCE_P2P_API =
  'https://p2p.binance.com/bapi/c2c/v2/friendly/c2corder/queryAdLatestPrice?takerAsset=ARS&makerAsset=USDT';
const CACHE_KEY = 'market:price';
const CACHE_TTL = 3600;
const REQUEST_TIMEOUT = 5000;

/**
 * Fetches the current ARS/USDT market price.
 * Tries CryptoMKT first, falls back to Binance P2P, then returns cached price.
 * Throws if all sources are unavailable and no cache exists.
 */
export async function getMarketPrice(): Promise<number> {
  let cryptomktError = 'not attempted';
  let binanceError = 'not attempted';

  // Try CryptoMKT API first
  try {
    const response = await axios.get<CryptoMktResponse>(CRYPTOMKT_API, {
      timeout: REQUEST_TIMEOUT,
    });

    // When querying a specific symbol the API may return the ticker directly
    // (flat object) or wrapped under the symbol key (keyed object).
    const tickerData: CryptoMktTickerData =
      response.data['USDTARS'] ?? (response.data as unknown as CryptoMktTickerData);
    if (!tickerData || !tickerData.last) {
      throw new Error('Unexpected response format: missing USDTARS.last field');
    }

    const price = parseFloat(tickerData.last);

    if (isNaN(price) || price <= 0) {
      throw new Error(`Invalid price value from CryptoMKT API: ${tickerData.last}`);
    }

    // Cache the successful result
    await redis.set(CACHE_KEY, price.toString(), 'EX', CACHE_TTL);
    console.log(`Market price fetched from CryptoMKT API: ${price} ARS/USDT`);

    return price;
  } catch (err) {
    cryptomktError = err instanceof Error ? err.message : String(err);
    console.warn(`CryptoMKT API failed: ${cryptomktError}. Attempting Binance P2P fallback...`);
  }

  // Try Binance P2P as fallback
  try {
    const response = await axios.get<BinanceP2PResponse>(BINANCE_P2P_API, {
      timeout: REQUEST_TIMEOUT,
    });

    const items = response.data.data;
    if (!items || items.length === 0) {
      throw new Error('Unexpected response format: empty data array from Binance P2P');
    }

    const price = parseFloat(items[0].adv.price);

    if (isNaN(price) || price <= 0) {
      throw new Error(`Invalid price value from Binance P2P: ${items[0].adv.price}`);
    }

    await redis.set(CACHE_KEY, price.toString(), 'EX', CACHE_TTL);
    console.log(`Market price fetched from Binance P2P fallback: ${price} ARS/USDT`);

    return price;
  } catch (err) {
    binanceError = err instanceof Error ? err.message : String(err);
    console.warn(`Binance P2P fallback failed: ${binanceError}. Checking Redis cache...`);
  }

  // Both APIs failed — attempt to return cached price
  const cachedPrice = await redis.get(CACHE_KEY);

  if (cachedPrice !== null) {
    const price = parseFloat(cachedPrice);
    console.log(`Returning cached price: ${price} ARS/USDT`);
    return price;
  }

  // No cache available — throw descriptive error
  const error = new Error(
    `Unable to fetch market price and no cached price available. ` +
      `CryptoMKT error: ${cryptomktError}, ` +
      `Binance fallback error: ${binanceError}`
  ) as MarketPriceError;

  error.cryptomktError = cryptomktError;
  error.binanceError = binanceError;

  throw error;
}

/**
 * Returns the currently cached price, or null if no cache entry exists.
 * Useful for monitoring and testing.
 */
export async function getCachedPrice(): Promise<number | null> {
  const cached = await redis.get(CACHE_KEY);
  return cached !== null ? parseFloat(cached) : null;
}

/**
 * Clears the cached market price.
 * Useful for testing and forcing a fresh fetch.
 */
export async function clearPriceCache(): Promise<void> {
  await redis.del(CACHE_KEY);
}
