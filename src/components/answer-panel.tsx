"use client";

import { useEffect, useState, type ReactNode } from "react";

import { displayDomain } from "@/lib/format";

export interface AnswerSource {
  title: string;
  url: string;
  snippet: string | null;
}

interface AnswerPanelProps {
  query: string;
  sources: AnswerSource[];
  /** Server-minted HMAC token; null when the API runs open (no SEARCH_API_TOKEN). */
  answerToken: string | null;
}

type AnswerStatus = "streaming" | "done" | "error";

/**
 * Streams an AI answer grounded in the page's search results. Renders
 * nothing on failure — the answer is a bonus, never a blocker.
 */
export function AnswerPanel({ query, sources, answerToken }: AnswerPanelProps) {
  const [text, setText] = useState("");
  const [status, setStatus] = useState<AnswerStatus>("streaming");

  // Fresh state per query is guaranteed by remounting: the results subtree
  // is keyed on the query in search/page.tsx.
  useEffect(() => {
    const controller = new AbortController();

    (async () => {
      try {
        const response = await fetch("/api/answer", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ query, results: sources, token: answerToken ?? undefined }),
          signal: controller.signal,
        });
        if (!response.ok || !response.body) throw new Error(`status ${response.status}`);

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let received = "";
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          received += decoder.decode(value, { stream: true });
          setText(received);
        }
        // An empty stream means the model call failed upstream — hide quietly.
        setStatus(received.trim().length > 0 ? "done" : "error");
      } catch {
        if (!controller.signal.aborted) setStatus("error");
      }
    })();

    return () => controller.abort();
    // sources are derived from the query's results; query identifies the run
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  if (status === "error") return null;

  return (
    <section
      aria-label="AI answer"
      className="animate-rise rounded-xl border border-hairline bg-surface p-5"
    >
      <p className="flex items-baseline gap-2.5">
        <span className="font-display text-lg italic leading-none text-ink">answer</span>
        <span className="font-mono text-xs text-faint">
          synthesized from {sources.length} results
        </span>
      </p>
      <div className="mt-2.5 whitespace-pre-wrap text-[0.95rem] leading-relaxed text-ink">
        {text.length > 0 ? (
          renderWithCitations(text, sources.length)
        ) : (
          <span className="text-faint">reading the results</span>
        )}
        {status === "streaming" && (
          <span aria-hidden className="animate-caret ml-0.5 inline-block h-4 w-[2px] translate-y-0.5 bg-accent" />
        )}
      </div>
      {status === "done" && (
        <p className="mt-3 flex flex-wrap gap-x-3 gap-y-1 border-t border-hairline pt-3 font-mono text-xs">
          {sources.map((source, index) => (
            <a
              key={`${source.url}-${index}`}
              href={`#result-${index + 1}`}
              className="text-faint hover:text-accent-ink"
            >
              [{index + 1}] {displayDomain(source.url)}
            </a>
          ))}
        </p>
      )}
    </section>
  );
}

/** Turns [n] citation markers into anchors pointing at the result cards. */
function renderWithCitations(text: string, sourceCount: number): ReactNode[] {
  // Models occasionally emit **bold** despite the plain-text instruction.
  text = text.replace(/\*\*/g, "");
  return text.split(/\[(\d+)\]/g).map((part, index) => {
    if (index % 2 === 0) return part;
    const n = Number.parseInt(part, 10);
    if (!Number.isInteger(n) || n < 1 || n > sourceCount) return `[${part}]`;
    return (
      <a
        key={index}
        href={`#result-${n}`}
        aria-label={`Source ${n}`}
        className="px-0.5 align-super font-mono text-[0.7rem] text-accent-ink hover:underline"
      >
        {n}
      </a>
    );
  });
}
