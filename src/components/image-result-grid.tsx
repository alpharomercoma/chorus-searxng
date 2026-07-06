import { displayDomain } from "@/lib/format";
import type { SearchResult } from "@/lib/types";

interface ImageResultGridProps {
  results: SearchResult[];
}

export function ImageResultGrid({ results }: ImageResultGridProps) {
  return (
    <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
      {results.map((result, index) => {
        const src = result.thumbnail ?? result.imgSrc;
        if (!src) return null;
        return (
          <li
            key={`${result.url}-${index}`}
            className="animate-rise"
            style={{ animationDelay: `${Math.min(index, 16) * 20}ms` }}
          >
            <a href={result.url} className="group block" title={result.title}>
              <figure>
                <div className="aspect-[4/3] overflow-hidden rounded-lg border border-hairline bg-surface">
                  {/* Arbitrary remote hosts — plain <img> instead of next/image. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={src}
                    alt={result.title}
                    loading="lazy"
                    referrerPolicy="no-referrer"
                    className="size-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                  />
                </div>
                <figcaption className="mt-1.5 truncate font-mono text-xs text-faint group-hover:text-muted">
                  {displayDomain(result.url)}
                </figcaption>
              </figure>
            </a>
          </li>
        );
      })}
    </ul>
  );
}
