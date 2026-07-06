"use client";

import { useEffect } from "react";

function isEditable(target: EventTarget | null): target is HTMLElement {
  return (
    target instanceof HTMLElement &&
    (target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target.isContentEditable)
  );
}

/**
 * Global shortcuts: "/" focuses search, Escape blurs it,
 * "[" / "]" follow the previous / next page links when present.
 */
export function KeyboardShortcuts() {
  useEffect(() => {
    function onKeyDown(event: KeyboardEvent) {
      if (event.metaKey || event.ctrlKey || event.altKey) return;

      if (event.key === "Escape" && isEditable(event.target)) {
        event.target.blur();
        return;
      }
      if (isEditable(event.target)) return;

      if (event.key === "/") {
        const input = document.querySelector<HTMLInputElement>("[data-search-input]");
        if (input) {
          event.preventDefault();
          input.focus();
          input.select();
        }
      } else if (event.key === "[" || event.key === "]") {
        const selector = event.key === "[" ? "[data-page-prev]" : "[data-page-next]";
        document.querySelector<HTMLAnchorElement>(selector)?.click();
      }
    }

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return null;
}
