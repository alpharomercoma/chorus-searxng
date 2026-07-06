import { hasValidBearer } from "@/lib/api-auth";
import { SearxngError, searxngSearch } from "@/lib/searxng";
import { isSearchCategory, isTimeRange } from "@/lib/types";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };

/**
 * Agent-friendly search endpoint.
 *
 * GET /api/search?q=<query>[&category=general|images|news|videos]
 *   [&time_range=day|week|month|year][&page=N][&safesearch=0|1|2][&language=code]
 *
 * If SEARCH_API_TOKEN is set, requires `Authorization: Bearer <token>`.
 */
export async function GET(request: Request) {
  if (!hasValidBearer(request)) {
    return Response.json({ error: "unauthorized" }, { status: 401, headers: NO_STORE });
  }

  const params = new URL(request.url).searchParams;
  const q = params.get("q")?.trim();
  if (!q) {
    return Response.json(
      { error: "missing query parameter q" },
      { status: 400, headers: NO_STORE },
    );
  }

  const rawCategory = params.get("category") ?? "general";
  const category = isSearchCategory(rawCategory) ? rawCategory : "general";
  const rawTimeRange = params.get("time_range");
  const timeRange = rawTimeRange && isTimeRange(rawTimeRange) ? rawTimeRange : undefined;
  const page = Math.max(1, Number.parseInt(params.get("page") ?? "1", 10) || 1);
  const rawSafesearch = params.get("safesearch");
  const safesearch =
    rawSafesearch && ["0", "1", "2"].includes(rawSafesearch)
      ? (Number(rawSafesearch) as 0 | 1 | 2)
      : undefined;
  const language = params.get("language") ?? undefined;

  try {
    const data = await searxngSearch({ q, category, page, timeRange, safesearch, language });
    return Response.json(data, { headers: NO_STORE });
  } catch (error) {
    const detail = error instanceof SearxngError ? error.message : "unexpected error";
    return Response.json(
      { error: "upstream search failed", detail },
      { status: 502, headers: NO_STORE },
    );
  }
}
