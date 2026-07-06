import type { SearchCategory, TimeRange } from "./types";

export interface SearchUrlParams {
  q: string;
  category?: SearchCategory;
  timeRange?: TimeRange;
  page?: number;
}

/** Builds a /search URL, omitting parameters that match the defaults. */
export function searchHref({ q, category, timeRange, page }: SearchUrlParams): string {
  const params = new URLSearchParams({ q });
  if (category && category !== "general") params.set("category", category);
  if (timeRange) params.set("time_range", timeRange);
  if (page && page > 1) params.set("page", String(page));
  return `/search?${params}`;
}
