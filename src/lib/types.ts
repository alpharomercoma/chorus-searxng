export const SEARCH_CATEGORIES = ["general", "images", "news", "videos"] as const;
export type SearchCategory = (typeof SEARCH_CATEGORIES)[number];

export const TIME_RANGES = ["day", "week", "month", "year"] as const;
export type TimeRange = (typeof TIME_RANGES)[number];

export interface SearchResult {
  title: string;
  url: string;
  snippet: string | null;
  engines: string[];
  publishedDate: string | null;
  thumbnail: string | null;
  imgSrc: string | null;
  score: number | null;
  category: string | null;
}

export interface SearchAnswer {
  answer: string;
  url: string | null;
  engine: string | null;
}

export interface InfoboxLink {
  title: string;
  url: string;
}

export interface Infobox {
  title: string | null;
  content: string | null;
  imgSrc: string | null;
  urls: InfoboxLink[];
}

export interface SearchResponse {
  query: string;
  category: SearchCategory;
  page: number;
  results: SearchResult[];
  answers: SearchAnswer[];
  infoboxes: Infobox[];
  suggestions: string[];
  meta: {
    source: "searxng";
    tookMs: number;
    hasMore: boolean;
  };
}

export function isSearchCategory(value: string): value is SearchCategory {
  return (SEARCH_CATEGORIES as readonly string[]).includes(value);
}

export function isTimeRange(value: string): value is TimeRange {
  return (TIME_RANGES as readonly string[]).includes(value);
}
