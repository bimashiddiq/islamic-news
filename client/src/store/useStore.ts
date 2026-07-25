import { create } from 'zustand';
import { useMemo } from 'react';
import type { Category, CityNode } from '../types';

interface AppState {
  cities: CityNode[];
  activeCategories: Set<Category>;
  selectedCityId: string | null;
  hoveredCityId: string | null;
  searchQuery: string;

  setCities: (c: CityNode[]) => void;
  toggleCategory: (c: Category) => void;
  clearCategories: () => void;
  selectCity: (id: string | null) => void;
  hoverCity: (id: string | null) => void;
  setSearchQuery: (q: string) => void;
}

export const useStore = create<AppState>((set) => ({
  cities: [],
  // No category selected by default — the globe shows everything on load.
  activeCategories: new Set<Category>(),
  selectedCityId: null,
  hoveredCityId: null,
  searchQuery: '',

  setCities: (cities) => set({ cities }),

  toggleCategory: (c) =>
    set((s) => {
      const next = new Set(s.activeCategories);
      if (next.has(c)) next.delete(c);
      else next.add(c);
      return { activeCategories: next };
    }),

  clearCategories: () => set({ activeCategories: new Set() }),

  selectCity: (id) => set({ selectedCityId: id }),
  hoverCity: (id) => set({ hoveredCityId: id }),
  setSearchQuery: (q) => set({ searchQuery: q }),
}));

// Select raw slices, derive with useMemo. Returning a fresh array straight
// from a zustand selector triggers React error #185 (infinite render loop),
// because the snapshot is a new reference on every render.
export function useFilteredCities(): CityNode[] {
  const cities = useStore((s) => s.cities);
  const activeCategories = useStore((s) => s.activeCategories);

  return useMemo(() => {
    if (activeCategories.size === 0) return cities.filter((c) => c.storyCount > 0);
    return cities.filter(
      (c) =>
        c.storyCount > 0 &&
        c.categories.some((cat) => activeCategories.has(cat)),
    );
  }, [cities, activeCategories]);
}
