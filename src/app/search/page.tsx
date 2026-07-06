import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";

import { AnswerPanel } from "@/components/answer-panel";
import { CategoryTabs } from "@/components/category-tabs";
import { ImageResultGrid } from "@/components/image-result-grid";
import { Pagination } from "@/components/pagination";
import { ResultCard } from "@/components/result-card";
import { SearchBar } from "@/components/search-bar";
import { ThemeToggle } from "@/components/theme-toggle";
import { TimeRangeSelect } from "@/components/time-range-select";
import { mintAnswerToken } from "@/lib/api-auth";
import { APP_NAME } from "@/lib/brand";
import { engineCredits } from "@/lib/format";
import { searxngSearch } from "@/lib/searxng";
import { searchHref } from "@/lib/search-url";
import {
  isSearchCategory,
  isTimeRange,
  type SearchCategory,
  type TimeRange,
} from "@/lib/types";

type SearchPageParams = Promise<Record<string, string | string[] | undefined>>;

function first(value: string | string[] | undefined): string {
  return (Array.isArray(value) ? value[0] : value) ?? "";
}

function parseParams(params: Record<string, string | string[] | undefined>) {
  const q = first(params.q).trim();
  const rawCategory = first(params.category);
  const category: SearchCategory = isSearchCategory(rawCategory) ? rawCategory : "general";
  const rawTimeRange = first(params.time_range);
  const timeRange: TimeRange | undefined = isTimeRange(rawTimeRange) ? rawTimeRange : undefined;
  const page = Math.max(1, Number.parseInt(first(params.page), 10) || 1);
  return { q, category, timeRange, page };
}

export async function generateMetadata({
  searchParams,
}: {
  searchParams: SearchPageParams;
}): Promise<Metadata> {
  const { q } = parseParams(await searchParams);
  return { title: q ? `${q} · ${APP_NAME}` : APP_NAME };
}

export default async function SearchPage({
  searchParams,
}: {
  searchParams: SearchPageParams;
}) {
  const { q, category, timeRange, page } = parseParams(await searchParams);
  if (!q) redirect("/");

  return (
    <div className="mx-auto w-full max-w-3xl flex-1 px-4">
      <header className="flex items-center gap-4 py-4">
        <Link
          href="/"
          className="font-display text-2xl italic tracking-tight"
          aria-label={`${APP_NAME} home`}
        >
          {APP_NAME}
        </Link>
        <div className="flex-1">
          <SearchBar
            key={`${q}-${category}`}
            variant="compact"
            initialQuery={q}
            category={category}
            timeRange={timeRange}
          />
        </div>
        <ThemeToggle />
      </header>

      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 border-b border-hairline">
        <CategoryTabs q={q} active={category} timeRange={timeRange} />
        <div className="pb-2">
          <TimeRangeSelect q={q} category={category} active={timeRange} />
        </div>
      </div>

      <Suspense
        key={`${q}|${category}|${timeRange ?? ""}|${page}`}
        fallback={<ResultsSkeleton />}
      >
        <ResultsSection q={q} category={category} timeRange={timeRange} page={page} />
      </Suspense>
    </div>
  );
}

async function ResultsSection({
  q,
  category,
  timeRange,
  page,
}: {
  q: string;
  category: SearchCategory;
  timeRange?: TimeRange;
  page: number;
}) {
  let data;
  try {
    data = await searxngSearch({ q, category, page, timeRange });
  } catch {
    return (
      <ErrorState
        message="The search backend didn't answer. It may be waking from sleep — retry in a few seconds."
        retryHref={searchHref({ q, category, timeRange, page })}
      />
    );
  }

  const credits = engineCredits(data.results);
  const creditLine = credits
    .slice(0, 5)
    .map(({ engine, count }) => `${engine} ×${count}`)
    .join(" · ");
  const extraEngines = credits.length > 5 ? ` · +${credits.length - 5} more` : "";
  const showAnswerPanel = category === "general" && page === 1 && data.results.length > 0;
  const answerSources = data.results
    .slice(0, 8)
    .map(({ title, url, snippet }) => ({ title, url, snippet }));

  return (
    <main className="flex flex-col gap-6 py-5 pb-16">
      {data.results.length > 0 && (
        <p className="font-mono text-xs text-faint">
          {creditLine}
          {extraEngines} — {(data.meta.tookMs / 1000).toFixed(1)}s
        </p>
      )}

      {data.answers.length > 0 && (
        <section
          aria-label="Instant answer"
          className="animate-rise rounded-xl border border-hairline bg-surface p-5"
        >
          <p className="font-mono text-xs text-faint">instant answer</p>
          <p className="mt-1.5 text-[0.95rem] leading-relaxed">{data.answers[0].answer}</p>
          {data.answers[0].url && (
            <a
              href={data.answers[0].url}
              className="mt-2 inline-block font-mono text-xs text-accent-ink hover:underline"
            >
              source
            </a>
          )}
        </section>
      )}

      {showAnswerPanel && (
        <AnswerPanel query={q} sources={answerSources} answerToken={mintAnswerToken(q)} />
      )}

      {data.results.length === 0 ? (
        <EmptyState q={q} category={category} timeRange={timeRange} />
      ) : category === "images" ? (
        <ImageResultGrid results={data.results} />
      ) : (
        <div className="flex flex-col gap-6">
          {data.results.map((result, index) => (
            <ResultCard key={`${result.url}-${index}`} result={result} position={index + 1} />
          ))}
        </div>
      )}

      {data.suggestions.length > 0 && (
        <p className="flex flex-wrap items-baseline gap-x-3 gap-y-1.5 border-t border-hairline pt-5 text-sm">
          <span className="font-mono text-xs text-faint">related</span>
          {data.suggestions.slice(0, 6).map((suggestion) => (
            <Link
              key={suggestion}
              href={searchHref({ q: suggestion, category })}
              className="text-muted hover:text-accent-ink hover:underline"
            >
              {suggestion}
            </Link>
          ))}
        </p>
      )}

      <Pagination
        q={q}
        category={category}
        timeRange={timeRange}
        page={page}
        hasMore={data.meta.hasMore}
      />
    </main>
  );
}

function ResultsSkeleton() {
  return (
    <div aria-hidden className="flex flex-col gap-7 py-6">
      {[0, 1, 2, 3, 4].map((i) => (
        <div key={i} className="flex flex-col gap-2">
          <div className="h-3 w-32 rounded bg-hairline" />
          <div className="h-4 w-3/4 rounded bg-hairline" />
          <div className="h-3 w-full max-w-prose rounded bg-hairline" />
        </div>
      ))}
    </div>
  );
}

function EmptyState({
  q,
  category,
  timeRange,
}: {
  q: string;
  category: SearchCategory;
  timeRange?: TimeRange;
}) {
  return (
    <div className="py-14 text-center">
      <p className="font-display text-2xl italic text-muted">no results from any engine</p>
      <p className="mt-2 text-sm text-muted">
        Try different words
        {timeRange && (
          <>
            , or{" "}
            <Link
              href={searchHref({ q, category })}
              className="text-accent-ink hover:underline"
            >
              clear the time filter
            </Link>
          </>
        )}
        .
      </p>
    </div>
  );
}

function ErrorState({ message, retryHref }: { message: string; retryHref: string }) {
  return (
    <div className="py-14 text-center">
      <p className="font-display text-2xl italic text-muted">the chorus is quiet</p>
      <p className="mx-auto mt-2 max-w-md text-sm text-muted">{message}</p>
      <Link
        href={retryHref}
        className="mt-4 inline-block rounded-lg border border-hairline bg-surface px-4 py-2 text-sm text-ink hover:border-accent"
      >
        Retry search
      </Link>
    </div>
  );
}
