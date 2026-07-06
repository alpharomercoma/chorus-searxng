import { streamText } from "ai";

import { hasValidAnswerToken, hasValidBearer } from "@/lib/api-auth";
import { searxngSearch } from "@/lib/searxng";

export const maxDuration = 60;

const MAX_SOURCES = 8;

interface AnswerSource {
  title: string;
  url: string;
  snippet: string | null;
}

/**
 * Streams an AI-synthesized answer grounded in SearXNG results.
 *
 * POST /api/answer { query: string, token?: string, results?: {title,url,snippet}[] }
 * Response: text/plain stream with [n] citations into the source list.
 *
 * Auth (only when SEARCH_API_TOKEN is set): a bearer header for external
 * agents, or the short-lived HMAC `token` the results page mints for the
 * browser answer panel.
 *
 * Uses the AI Gateway default provider: OIDC auth on Vercel deployments,
 * AI_GATEWAY_API_KEY locally.
 */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    query?: unknown;
    token?: unknown;
    results?: unknown;
  } | null;
  const query = typeof body?.query === "string" ? body.query.trim() : "";
  if (!query) {
    return Response.json({ error: "missing query" }, { status: 400 });
  }

  if (!hasValidBearer(request) && !hasValidAnswerToken(query, body?.token)) {
    return Response.json({ error: "unauthorized" }, { status: 401 });
  }

  let sources: AnswerSource[] = Array.isArray(body?.results)
    ? body.results
        .filter(
          (r): r is { title?: unknown; url?: unknown; snippet?: unknown } =>
            typeof r === "object" && r !== null,
        )
        .flatMap((r) =>
          typeof r.url === "string"
            ? [
                {
                  title: typeof r.title === "string" ? r.title : r.url,
                  url: r.url,
                  snippet: typeof r.snippet === "string" ? r.snippet : null,
                },
              ]
            : [],
        )
        .slice(0, MAX_SOURCES)
    : [];

  if (sources.length === 0) {
    try {
      const search = await searxngSearch({ q: query });
      sources = search.results.slice(0, MAX_SOURCES);
    } catch {
      return Response.json({ error: "no sources available" }, { status: 502 });
    }
  }
  if (sources.length === 0) {
    return Response.json({ error: "no sources available" }, { status: 404 });
  }

  const sourceBlock = sources
    .map((s, i) => `[${i + 1}] ${s.title} (${s.url})\n${s.snippet ?? ""}`)
    .join("\n\n");

  const result = streamText({
    // Haiku is fast for streaming answers and available on the Gateway free
    // tier (Sonnet/Opus require purchased credits).
    model: process.env.ANSWER_MODEL ?? "anthropic/claude-haiku-4.5",
    system:
      "You answer search queries using ONLY the numbered sources provided. " +
      "Be concise: a short paragraph, or a tight list when the question calls for one. " +
      "Cite sources inline as [n] after the claims they support. " +
      "If the sources are insufficient to answer, say so plainly. " +
      "Write plain sentences only: no markdown of any kind — no **bold**, " +
      "no headings, no bullet markers.",
    prompt: `Question: ${query}\n\nSources:\n${sourceBlock}`,
  });

  return result.toTextStreamResponse();
}
