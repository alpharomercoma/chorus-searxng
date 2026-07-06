import type { SearchResult } from "./types";

export function displayDomain(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

const RELATIVE_UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 3600],
  ["month", 30 * 24 * 3600],
  ["week", 7 * 24 * 3600],
  ["day", 24 * 3600],
  ["hour", 3600],
  ["minute", 60],
];

export function relativeTime(isoDate: string): string | null {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return null;
  const seconds = (date.getTime() - Date.now()) / 1000;
  const magnitude = Math.abs(seconds);
  const formatter = new Intl.RelativeTimeFormat("en", { numeric: "always", style: "narrow" });
  for (const [unit, unitSeconds] of RELATIVE_UNITS) {
    if (magnitude >= unitSeconds) {
      return formatter.format(Math.round(seconds / unitSeconds), unit);
    }
  }
  return "now";
}

export interface EngineCredit {
  engine: string;
  count: number;
}

/** Tallies which engines contributed results, most voices first. */
export function engineCredits(results: SearchResult[]): EngineCredit[] {
  const counts = new Map<string, number>();
  for (const result of results) {
    for (const engine of result.engines) {
      counts.set(engine, (counts.get(engine) ?? 0) + 1);
    }
  }
  return [...counts.entries()]
    .map(([engine, count]) => ({ engine, count }))
    .sort((a, b) => b.count - a.count || a.engine.localeCompare(b.engine));
}
