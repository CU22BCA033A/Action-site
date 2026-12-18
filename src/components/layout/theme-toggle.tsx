"use client";

import { Moon, Sun } from "lucide-react";
import { useSyncExternalStore } from "react";
import { useT } from "@/components/i18n/i18n-provider";

type Theme = "dark" | "light";

function readTheme(): Theme {
  return document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
}

function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

/**
 * Switches theme with the portfolio site's circular reveal (View Transitions
 * API) spreading from the toggle. The choice is saved in a first-party cookie
 * that the server reads, so the next page load never flashes.
 */
export function toggleTheme(from?: HTMLElement | null) {
  const root = document.documentElement;
  const next: Theme = readTheme() === "light" ? "dark" : "light";
  const apply = () => {
    root.setAttribute("data-theme", next);
    document.cookie = `theme=${next}; Path=/; Max-Age=31536000; SameSite=Lax${location.protocol === "https:" ? "; Secure" : ""}`;
  };
  if (from) {
    const r = from.getBoundingClientRect();
    root.style.setProperty("--reveal-x", `${r.left + r.width / 2}px`);
    root.style.setProperty("--reveal-y", `${r.top + r.height / 2}px`);
  }
  const d = document as Document & { startViewTransition?: (cb: () => void) => unknown };
  if (d.startViewTransition && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) d.startViewTransition(apply);
  else apply();
}

export function ThemeToggle({ className = "" }: { className?: string }) {
  const t = useT();
  const theme = useSyncExternalStore(subscribeTheme, readTheme, () => null);


  const label = theme === "light" ? t("theme.toDark") : t("theme.toLight");
  return (
    <button
      type="button"
      onClick={(e) => toggleTheme(e.currentTarget)}
      aria-label={label}
      title={label}
      className={`relative inline-flex size-11 items-center justify-center overflow-hidden rounded-md border border-line text-muted hover:text-text ${className}`}
    >
      <Sun className={`absolute size-4 transition-all duration-500 ${theme === "light" ? "rotate-90 scale-0 opacity-0" : "rotate-0 scale-100 opacity-100"}`} aria-hidden="true" />
      <Moon className={`absolute size-4 transition-all duration-500 ${theme === "light" ? "rotate-0 scale-100 opacity-100" : "-rotate-90 scale-0 opacity-0"}`} aria-hidden="true" />
    </button>
  );
}
