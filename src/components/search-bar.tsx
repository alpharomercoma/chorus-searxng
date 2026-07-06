"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

import { searchHref } from "@/lib/search-url";
import { SEARCH_CATEGORIES, type SearchCategory, type TimeRange } from "@/lib/types";

interface SearchBarProps {
  variant: "hero" | "compact";
  initialQuery?: string;
  category?: SearchCategory;
  timeRange?: TimeRange;
  /** Hero-only: show category chips under the field. */
  showCategories?: boolean;
}

export function SearchBar({
  variant,
  initialQuery = "",
  category = "general",
  timeRange,
  showCategories = false,
}: SearchBarProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [activeCategory, setActiveCategory] = useState<SearchCategory>(category);

  function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    const q = inputRef.current?.value.trim();
    if (!q) return;
    router.push(searchHref({ q, category: activeCategory, timeRange }));
  }

  const hero = variant === "hero";

  return (
    <div className={hero ? "w-full flex flex-col gap-5" : "w-full"}>
      <form onSubmit={onSubmit} role="search" className="relative w-full">
        <input
          ref={inputRef}
          data-search-input
          type="search"
          name="q"
          defaultValue={initialQuery}
          autoFocus={hero}
          autoComplete="off"
          spellCheck={false}
          placeholder="Search…"
          aria-label="Search query"
          className={`peer w-full rounded-xl border border-hairline bg-surface text-ink placeholder:text-faint focus:border-accent focus:outline-none focus-visible:outline-none transition-colors duration-150 [&::-webkit-search-cancel-button]:appearance-none ${
            hero ? "px-5 py-4 text-lg shadow-sm" : "px-4 py-2 text-[0.95rem]"
          }`}
        />
        <kbd
          aria-hidden
          className={`absolute right-4 top-1/2 -translate-y-1/2 rounded border border-hairline px-1.5 py-0.5 font-mono text-xs text-faint transition-opacity duration-150 peer-focus:opacity-0 max-sm:hidden ${
            hero ? "" : "right-3"
          }`}
        >
          /
        </kbd>
      </form>

      {showCategories && (
        <div className="flex justify-center gap-1" role="radiogroup" aria-label="Search category">
          {SEARCH_CATEGORIES.map((cat) => (
            <button
              key={cat}
              type="button"
              role="radio"
              aria-checked={activeCategory === cat}
              onClick={() => setActiveCategory(cat)}
              className={`rounded-full px-3.5 py-1 text-sm capitalize transition-colors duration-150 ${
                activeCategory === cat
                  ? "bg-ink text-paper"
                  : "text-muted hover:text-ink"
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
