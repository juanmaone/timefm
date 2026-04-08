import { useState, useEffect, useCallback } from 'react';
import type { MarketStatus, MarketStatusState } from '../types/market';
import { fetchMarketStatus } from '../services/api';

const POLL_INTERVAL_MS = 60_000; // 60 seconds per UI-05 requirement

/**
 * Fetches and polls /api/market-status every 60 seconds.
 *
 * Polling behavior (per 03-UI-SPEC.md Interaction Contract):
 * - Initial fetch on mount
 * - During poll: previous data stays visible, no spinner replaces card
 * - On error: error string set, previous data stays visible
 * - Cleans up interval on unmount
 */
export function useMarketStatus(): MarketStatusState {
  const [state, setState] = useState<MarketStatusState>({
    data: null,
    loading: true,
    error: null,
  });

  const doFetch = useCallback(async () => {
    try {
      const data: MarketStatus = await fetchMarketStatus();
      setState({ data, loading: false, error: null });
    } catch (_err) {
      setState((prev) => ({
        ...prev,
        loading: false,
        error: 'Error al actualizar — reintentando...',
      }));
    }
  }, []);

  useEffect(() => {
    // Initial fetch on mount
    doFetch();

    // Poll every 60 seconds
    const intervalId = setInterval(doFetch, POLL_INTERVAL_MS);

    // Cleanup on unmount
    return () => clearInterval(intervalId);
  }, [doFetch]);

  return state;
}
