import Link from "next/link";

import { searchHref } from "@/lib/search-url";
import type { SearchCategory, TimeRange } from "@/lib/types";

interface PaginationProps {
  q: string;
  category: SearchCategory;
  timeRange?: TimeRange;
  page: number;
  hasMore: boolean;
}

export function Pagination({ q, category, timeRange, page, hasMore }: PaginationProps) {
  if (page <= 1 && !hasMore) return null;

  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-between border-t border-hairline pt-5 font-mono text-sm"
    >
      {page > 1 ? (
        <Link
          data-page-prev
          href={searchHref({ q, category, timeRange, page: page - 1 })}
          className="text-muted hover:text-ink"
        >
          ← previous
        </Link>
      ) : (
        <span aria-hidden className="select-none text-hairline">
          ← previous
        </span>
      )}
      <span className="text-xs text-faint">page {page}</span>
      {hasMore ? (
        <Link
          data-page-next
          href={searchHref({ q, category, timeRange, page: page + 1 })}
          className="text-muted hover:text-ink"
        >
          next →
        </Link>
      ) : (
        <span aria-hidden className="select-none text-hairline">
          next →
        </span>
      )}
    </nav>
  );
}
