import Link from "next/link";

import { searchHref } from "@/lib/search-url";
import { SEARCH_CATEGORIES, type SearchCategory, type TimeRange } from "@/lib/types";

interface CategoryTabsProps {
  q: string;
  active: SearchCategory;
  timeRange?: TimeRange;
}

export function CategoryTabs({ q, active, timeRange }: CategoryTabsProps) {
  return (
    <nav aria-label="Search categories" className="flex gap-5">
      {SEARCH_CATEGORIES.map((category) => {
        const isActive = category === active;
        return (
          <Link
            key={category}
            href={searchHref({ q, category, timeRange })}
            aria-current={isActive ? "page" : undefined}
            className={`relative pb-2 text-sm capitalize transition-colors duration-150 ${
              isActive
                ? "text-ink after:absolute after:inset-x-0 after:bottom-0 after:h-0.5 after:rounded-full after:bg-accent"
                : "text-muted hover:text-ink"
            }`}
          >
            {category}
          </Link>
        );
      })}
    </nav>
  );
}
