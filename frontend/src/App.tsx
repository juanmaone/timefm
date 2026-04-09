import { useState } from 'react';
import { MarketCard } from './components/MarketCard';
import { DemoToggle } from './components/DemoToggle';
import { PriceChart } from './components/PriceChart';
import { useMarketStatus } from './hooks/useMarketStatus';
import type { MarketStatus } from './types/market';
import styles from './App.module.css';

/**
 * Root component.
 * Assembles MarketCard + DemoToggle with shared market status state.
 * useMarketStatus polls every 60s; DemoToggle can override via /api/simulate.
 * Per UI-SPEC App Layout section.
 */
function App() {
  const { data, loading, error } = useMarketStatus();

  // Allow DemoToggle to update the displayed status immediately (optimistic update from response body)
  const [overrideData, setOverrideData] = useState<MarketStatus | null>(null);

  const displayData = overrideData ?? data;

  return (
    <main className={styles.page}>
      <MarketCard
        data={displayData}
        loading={loading}
        error={error}
      />
      <PriceChart />
      <DemoToggle onSimulated={(status) => setOverrideData(status)} />
    </main>
  );
}

export default App;
