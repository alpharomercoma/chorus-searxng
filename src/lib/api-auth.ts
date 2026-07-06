import "server-only";

import { createHmac, timingSafeEqual } from "node:crypto";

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

const ANSWER_TOKEN_TTL_MS = 10 * 60_000;

/**
 * Short-lived HMAC token letting the browser answer panel call /api/answer
 * without shipping SEARCH_API_TOKEN to the client. Minted server-side on
 * each results-page render, bound to the query and an expiry. Header-based
 * checks (Origin, Sec-Fetch-Site) are spoofable by non-browser clients, so
 * they are deliberately not used here.
 */
export function mintAnswerToken(query: string): string | null {
  const secret = process.env.SEARCH_API_TOKEN;
  if (!secret) return null;
  const expires = Date.now() + ANSWER_TOKEN_TTL_MS;
  return `${expires}.${signAnswerToken(secret, query, expires)}`;
}

/** Accepts anything when SEARCH_API_TOKEN is unset — the API is open then. */
export function hasValidAnswerToken(query: string, token: unknown): boolean {
  const secret = process.env.SEARCH_API_TOKEN;
  if (!secret) return true;
  if (typeof token !== "string") return false;
  const [rawExpires, signature] = token.split(".");
  const expires = Number.parseInt(rawExpires ?? "", 10);
  if (!Number.isFinite(expires) || expires < Date.now() || !signature) return false;
  const expected = Buffer.from(signAnswerToken(secret, query, expires));
  const provided = Buffer.from(signature);
  return provided.length === expected.length && timingSafeEqual(provided, expected);
}

function signAnswerToken(secret: string, query: string, expires: number): string {
  return createHmac("sha256", secret).update(`answer\n${expires}\n${query}`).digest("hex");
}
