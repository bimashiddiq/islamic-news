export type Category =
  | 'islam'
  | 'youtube'
  | 'politics'
  | 'humanitarian'
  | 'culture'
  | 'economy'
  | 'technology'
  | 'education'
  | 'climate';

export interface CityNode {
  id: string;
  name: string;
  country: string;
  countryCode: string;
  continent: string;
  lat: number;
  lng: number;
  timezone: string;
  storyCount: number;
  lastUpdated: string;
  topHeadlines: string[];
  categories: Category[];
}

export interface NewsStory {
  id: string;
  cityId: string;
  title: string;
  summary: string;
  url: string;
  source: string;
  sourceLogo: string | null;
  category: Category;
  language: string;
  imageUrl: string | null;
  publishedAt: string;
  fetchedAt: string;
}

export interface CategoryInfo {
  slug: Category;
  label: string;
  color: string;
  icon: string;
  description: string;
  count: number;
}

export interface Stats {
  cities: number;
  stories: number;
  sources: number;
  lastFetch: string | null;
  live: boolean;
}

export interface Paginated<T> {
  stories: T[];
  total: number;
  page: number;
  limit: number;
  hasMore: boolean;
}

export interface SummaryItem {
  headline: string;
  category: Category;
  city: string;
  country: string;
  source: string;
  url: string;
  publishedAt: string;
}

export interface DailySummary {
  date: string;
  generatedAt: string;
  storyCount: number;
  cityCount: number;
  intro: string;
  themes: {
    category: Category;
    label: string;
    icon: string;
    count: number;
    lead: string;
    items: SummaryItem[];
  }[];
}
