import "server-only";

import type {
  Infobox,
  SearchAnswer,
  SearchCategory,
  SearchResponse,
  SearchResult,
  TimeRange,
} from "./types";

export interface SearxngParams {
  q: string;
  category?: SearchCategory;
  page?: number;
  timeRange?: TimeRange;
  safesearch?: 0 | 1 | 2;
  language?: string;
}

export class SearxngError extends Error {
  constructor(
    message: string,
    public readonly status?: number,
  ) {
    super(message);
    this.name = "SearxngError";
  }
}

const REQUEST_TIMEOUT_MS = 25_000; // generous: free HF Spaces cold-start slowly

/**
 * Server-side SearXNG client. Results from SearXNG are dynamic dicts whose
 * fields vary by engine and version, so every field is normalized defensively.
 */
export async function searxngSearch(params: SearxngParams): Promise<SearchResponse> {
  const baseUrl = process.env.SEARXNG_URL?.replace(/\/+$/, "");
  if (!baseUrl) {
    throw new SearxngError("SEARXNG_URL environment variable is not set");
  }

  const category = params.category ?? "general";
  const page = Math.max(1, params.page ?? 1);

  const search = new URLSearchParams({
    q: params.q,
    format: "json",
    categories: category,
    pageno: String(page),
  });
  if (params.timeRange) search.set("time_range", params.timeRange);
  if (params.safesearch !== undefined) search.set("safesearch", String(params.safesearch));
  if (params.language) search.set("language", params.language);

  const headers: Record<string, string> = { Accept: "application/json" };
  // Private HF Space: authenticate server-to-server with a read-scoped token.
  if (process.env.HF_TOKEN) {
    headers.Authorization = `Bearer ${process.env.HF_TOKEN}`;
  }

  const started = Date.now();
  let response: Response;
  try {
    response = await fetch(`${baseUrl}/search?${search}`, {
      headers,
      cache: "no-store",
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    });
  } catch (error) {
    const reason = error instanceof Error && error.name === "TimeoutError"
      ? "timed out (the search instance may be cold-starting — retry in a moment)"
      : error instanceof Error
        ? error.message
        : "unknown error";
    throw new SearxngError(`SearXNG request failed: ${reason}`);
  }

  if (!response.ok) {
    throw new SearxngError(`SearXNG responded with ${response.status}`, response.status);
  }

  let raw: Record<string, unknown>;
  try {
    raw = (await response.json()) as Record<string, unknown>;
  } catch {
    throw new SearxngError("SearXNG returned a non-JSON response");
  }

  const results = normalizeResults(raw.results);
  return {
    query: params.q,
    category,
    page,
    results,
    answers: normalizeAnswers(raw.answers),
    infoboxes: normalizeInfoboxes(raw.infoboxes),
    suggestions: normalizeSuggestions(raw.suggestions),
    meta: {
      source: "searxng",
      tookMs: Date.now() - started,
      // SearXNG's JSON output has no reliable total count; prev/next only.
      hasMore: results.length > 0,
    },
  };
}

function asString(value: unknown): string | null {
  return typeof value === "string" && value.length > 0 ? value : null;
}

/**
 * Engine results are untrusted input: only allow http(s) URLs so a hostile
 * engine can't inject javascript:/data: hrefs into the UI.
 */
function asHttpUrl(value: unknown): string | null {
  const str = asString(value);
  if (!str) return null;
  try {
    const protocol = new URL(str).protocol;
    return protocol === "http:" || protocol === "https:" ? str : null;
  } catch {
    return null;
  }
}

function normalizeResults(value: unknown): SearchResult[] {
  if (!Array.isArray(value)) return [];
  const results: SearchResult[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) continue;
    const raw = item as Record<string, unknown>;
    const url = asHttpUrl(raw.url);
    if (!url) continue;
    const engines = Array.isArray(raw.engines)
      ? raw.engines.filter((e): e is string => typeof e === "string")
      : [];
    const engine = asString(raw.engine);
    results.push({
      title: asString(raw.title) ?? url,
      url,
      snippet: asString(raw.content),
      engines: engines.length > 0 ? engines : engine ? [engine] : [],
      publishedDate: asString(raw.publishedDate),
      thumbnail: asHttpUrl(raw.thumbnail) ?? asHttpUrl(raw.img_src),
      imgSrc: asHttpUrl(raw.img_src),
      score: typeof raw.score === "number" ? raw.score : null,
      category: asString(raw.category),
    });
  }
  return results;
}

function normalizeAnswers(value: unknown): SearchAnswer[] {
  if (!Array.isArray(value)) return [];
  const answers: SearchAnswer[] = [];
  for (const item of value) {
    // Older SearXNG versions emit plain strings; current emits objects.
    if (typeof item === "string" && item.length > 0) {
      answers.push({ answer: item, url: null, engine: null });
    } else if (typeof item === "object" && item !== null) {
      const raw = item as Record<string, unknown>;
      const answer = asString(raw.answer);
      if (answer) {
        answers.push({ answer, url: asHttpUrl(raw.url), engine: asString(raw.engine) });
      }
    }
  }
  return answers;
}

function normalizeInfoboxes(value: unknown): Infobox[] {
  if (!Array.isArray(value)) return [];
  const infoboxes: Infobox[] = [];
  for (const item of value) {
    if (typeof item !== "object" || item === null) continue;
    const raw = item as Record<string, unknown>;
    const urls = Array.isArray(raw.urls)
      ? raw.urls.flatMap((u) => {
          if (typeof u !== "object" || u === null) return [];
          const link = u as Record<string, unknown>;
          const url = asHttpUrl(link.url);
          return url ? [{ title: asString(link.title) ?? url, url }] : [];
        })
      : [];
    infoboxes.push({
      title: asString(raw.infobox),
      content: asString(raw.content),
      imgSrc: asHttpUrl(raw.img_src),
      urls,
    });
  }
  return infoboxes;
}

function normalizeSuggestions(value: unknown): string[] {
  if (!Array.isArray(value)) return [];
  return value.filter((s): s is string => typeof s === "string" && s.length > 0);
}
