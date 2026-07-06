import { SearchBar } from "@/components/search-bar";
import { ThemeToggle } from "@/components/theme-toggle";
import { APP_NAME, APP_TAGLINE } from "@/lib/brand";

export default function Home() {
  return (
    <>
      <header className="flex justify-end px-4 py-3">
        <ThemeToggle />
      </header>
      <main className="flex flex-1 items-center justify-center px-4 pb-24">
        <div className="flex w-full max-w-xl flex-col items-center gap-8">
          <div className="animate-rise text-center">
            <h1 className="font-display text-6xl italic tracking-tight">{APP_NAME}</h1>
            <p className="mt-3 text-[0.95rem] text-muted">{APP_TAGLINE}</p>
          </div>
          <div className="animate-rise w-full" style={{ animationDelay: "80ms" }}>
            <SearchBar variant="hero" showCategories />
          </div>
        </div>
      </main>
      <footer className="px-4 pb-6 text-center">
        <p className="font-mono text-xs text-faint">
          self-hosted searxng · no tracking · for agents:{" "}
          <code className="rounded border border-hairline px-1 py-0.5">
            GET /api/search?q=…
          </code>
        </p>
      </footer>
    </>
  );
}
