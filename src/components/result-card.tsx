import { displayDomain, relativeTime } from "@/lib/format";
import type { SearchResult } from "@/lib/types";

interface ResultCardProps {
  result: SearchResult;
  /** 1-based position; used for citation anchors and entry stagger. */
  position: number;
}

export function ResultCard({ result, position }: ResultCardProps) {
  const published = result.publishedDate ? relativeTime(result.publishedDate) : null;

  return (
    <article
      id={`result-${position}`}
      className="animate-rise scroll-mt-28 target:rounded-lg target:bg-surface target:px-3 target:py-2 target:-mx-3"
      style={{ animationDelay: `${Math.min(position - 1, 12) * 25}ms` }}
    >
      <p className="flex items-baseline gap-2 font-mono text-xs text-faint">
        <span className="truncate text-muted">{displayDomain(result.url)}</span>
        {result.engines.length > 0 && (
          <span className="truncate max-sm:hidden">via {result.engines.join(", ")}</span>
        )}
        {published && <span className="shrink-0">· {published}</span>}
      </p>
      <h3 className="mt-0.5 text-[1.05rem] font-medium leading-snug">
        <a
          href={result.url}
          className="text-accent-ink decoration-accent/50 decoration-2 underline-offset-2 hover:underline"
        >
          {result.title}
        </a>
      </h3>
      {result.snippet && (
        <p className="mt-1 line-clamp-3 max-w-prose text-[0.9rem] leading-relaxed text-muted">
          {result.snippet}
        </p>
      )}
    </article>
  );
}
