import { useEffect, useState } from 'react';
import { api } from './api/client';
import type { CategoryInfo, Stats } from './types';
import { useStore, useFilteredCities } from './store/useStore';
import { GlobeView } from './components/Globe/GlobeView';
import { CardPanel } from './components/Panel/CardPanel';
import { CategoryBar } from './components/Filters/CategoryBar';
import { Header } from './components/Layout/Header';
import { StatsBar } from './components/Layout/StatsBar';
import { Loading } from './components/UI/Loading';
import { ErrorBoundary } from './components/UI/ErrorBoundary';
import { DailySummary } from './components/Summary/DailySummary';

export default function App() {
  const setCities = useStore((s) => s.setCities);
  const selectCity = useStore((s) => s.selectCity);
  const hoverCity = useStore((s) => s.hoverCity);
  const selectedCityId = useStore((s) => s.selectedCityId);
  const filteredCities = useFilteredCities();

  const [categories, setCategories] = useState<CategoryInfo[]>([]);
  const [stats, setStats] = useState<Stats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const [citiesRes, catRes, statsRes] = await Promise.all([
          api.cities(),
          api.categories(),
          api.stats(),
        ]);
        if (!alive) return;
        setCities(citiesRes.cities);
        setCategories(catRes.categories);
        setStats(statsRes);
      } catch {
        if (alive) setError('Could not reach the news service.');
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
    };
  }, [setCities]);

  // Refresh stats every 60s.
  useEffect(() => {
    const t = setInterval(() => {
      api.stats().then(setStats).catch(() => {});
    }, 60_000);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="relative h-full w-full overflow-hidden">
      {/* Globe fills viewport */}
      <div
        className="absolute inset-0 transition-opacity duration-500"
        style={{ opacity: selectedCityId ? 0.35 : 1 }}
      >
        <ErrorBoundary>
          <GlobeView
            cities={filteredCities}
            selectedCityId={selectedCityId}
            onSelect={selectCity}
            onHover={hoverCity}
          />
        </ErrorBoundary>
      </div>

      {loading && <Loading />}

      {error && (
        <div className="absolute inset-0 z-40 flex items-center justify-center">
          <div className="rounded-sm border border-hairline bg-raised px-6 py-5 text-center">
            <p className="text-champagne">{error}</p>
            <p className="eyebrow mt-2 text-faint">The service may be starting up</p>
          </div>
        </div>
      )}

      <Header />

      {/* Daily digest — top-right on desktop, top-centered on mobile */}
      <div className="pointer-events-none absolute left-1/2 top-40 z-20 -translate-x-1/2 md:left-auto md:right-6 md:top-7 md:translate-x-0">
        <DailySummary />
      </div>

      {/* Filter dropdown top-center */}
      <div className="pointer-events-none absolute left-1/2 top-24 z-20 -translate-x-1/2 md:top-7">
        <CategoryBar categories={categories} />
      </div>

      {/* Stats bar bottom-center */}
      <div className="pointer-events-none absolute bottom-6 left-1/2 z-20 -translate-x-1/2">
        <StatsBar stats={stats} />
      </div>

      {selectedCityId && <CardPanel cityId={selectedCityId} />}
    </div>
  );
}
