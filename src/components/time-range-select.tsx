import Link from "next/link";

import { searchHref } from "@/lib/search-url";
import { TIME_RANGES, type SearchCategory, type TimeRange } from "@/lib/types";

interface TimeRangeSelectProps {
  q: string;
  category: SearchCategory;
  active?: TimeRange;
}

const LABELS: Record<TimeRange, string> = {
  day: "24h",
  week: "week",
  month: "month",
  year: "year",
};

export function TimeRangeSelect({ q, category, active }: TimeRangeSelectProps) {
  return (
    <nav aria-label="Time range" className="flex items-center gap-3 font-mono text-xs">
      <Link
        href={searchHref({ q, category })}
        className={active ? "text-faint hover:text-ink" : "text-ink"}
        aria-current={active ? undefined : "true"}
      >
        any time
      </Link>
      {TIME_RANGES.map((range) => (
        <Link
          key={range}
          href={searchHref({ q, category, timeRange: range })}
          className={active === range ? "text-ink" : "text-faint hover:text-ink"}
          aria-current={active === range ? "true" : undefined}
        >
          {LABELS[range]}
        </Link>
      ))}
    </nav>
  );
}
