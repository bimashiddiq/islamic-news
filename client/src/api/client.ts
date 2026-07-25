import type {
  CategoryInfo,
  CityNode,
  DailySummary,
  NewsStory,
  Paginated,
  Stats,
} from '../types';

const BASE = import.meta.env.VITE_API_BASE ?? '/api';

async function get<T>(path: string, params?: Record<string, string | number | undefined>): Promise<T> {
  const url = new URL(`${BASE}${path}`, window.location.origin);
  if (params) {
    for (const [k, v] of Object.entries(params)) {
      if (v !== undefined && v !== '') url.searchParams.set(k, String(v));
    }
  }
  const res = await fetch(url.toString(), {
    headers: { Accept: 'application/json' },
  });
  if (!res.ok) {
    throw new Error(`API ${res.status}: ${path}`);
  }
  return res.json() as Promise<T>;
}

export const api = {
  cities: () => get<{ cities: CityNode[]; total: number }>('/cities'),

  city: (id: string) =>
    get<{ city: CityNode; stories: NewsStory[] }>(`/cities/${id}`),

  cityStories: (id: string, page = 1, category?: string) =>
    get<Paginated<NewsStory>>(`/cities/${id}/stories`, { page, limit: 20, category }),

  categories: () => get<{ categories: CategoryInfo[] }>('/categories'),

  stats: () => get<Stats>('/stats'),

  search: (q: string, page = 1) =>
    get<{ query: string } & Paginated<NewsStory>>('/search', { q, page }),

  summary: () => get<DailySummary>('/summary'),
};
