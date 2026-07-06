import "server-only";

import { timingSafeEqual } from "node:crypto";

/**
 * Bearer-token gate for the agent-facing API. When SEARCH_API_TOKEN is unset
 * the API is open (personal-instance default).
 */
export function hasValidBearer(request: Request): boolean {
  const token = process.env.SEARCH_API_TOKEN;
  if (!token) return true;
  const header = request.headers.get("authorization");
  if (!header?.startsWith("Bearer ")) return false;
  const provided = Buffer.from(header.slice("Bearer ".length));
  const expected = Buffer.from(token);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

/**
 * Auth for /api/answer: same-origin browser requests (the answer panel) pass
 * without a token; external callers need the bearer. Blocks drive-by use of
 * the AI Gateway budget while keeping the UI tokenless.
 */
export function isSameOriginOrBearer(request: Request): boolean {
  if (request.headers.get("sec-fetch-site") === "same-origin") return true;
  if (!process.env.SEARCH_API_TOKEN) return true;
  return hasValidBearer(request);
}
