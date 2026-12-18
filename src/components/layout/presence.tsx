"use client";

import { useEffect, useSyncExternalStore } from "react";

export type Counts = { total: number; live: number };

const KEY = "ax-visitor-id";
const BEAT_MS = 30_000;

// Shared between the heartbeat (mounted once on every page) and any counter that shows the numbers.
let counts: Counts | null = null;
const listeners = new Set<() => void>();
function publish(next: Counts) {
  counts = next;
  listeners.forEach((l) => l());
}

/** The latest real counts from the server, or null before the first answer. */
export function usePresenceCounts(): Counts | null {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => counts,
    () => null,
  );
}

/** The browser's random id, kept in localStorage; it counts once towards the total. */
function browserId(): string {
  try {
    const saved = localStorage.getItem(KEY);
    if (saved && /^[a-f0-9-]{16,64}$/i.test(saved)) return saved;
    const id = crypto.randomUUID();
    localStorage.setItem(KEY, id);
    return id;
  } catch {
    return crypto.randomUUID();
  }
}

/**
 * Heartbeat for this tab, on every page: public pages, live rooms, the
 * projector, the team console and admin. The tab id lives only in memory, so
 * every open tab or window counts as one live viewer, even on one device.
 * Background tabs keep beating (browsers slow them to about once a minute).
 */
export function PresenceBeat() {
  useEffect(() => {
    // Automated browsers (tests, WebDriver crawlers) read the numbers without being counted.
    const counted = !navigator.webdriver;
    const id = counted ? browserId() : "";
    const tab = crypto.randomUUID();
    let alive = true;

    const beat = async () => {
      try {
        const res = await fetch(
          "/api/visitors",
          counted
            ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id, tab }), cache: "no-store" }
            : { cache: "no-store" },
        );
        if (!res.ok) return;
        const data = (await res.json()) as Partial<Counts>;
        if (alive && typeof data.total === "number" && typeof data.live === "number") publish({ total: data.total, live: data.live });
      } catch {
        /* offline: keep the last numbers */
      }
    };
    const leave = () => {
      if (counted) navigator.sendBeacon?.("/api/visitors", new Blob([JSON.stringify({ tab, leave: true })], { type: "application/json" }));
    };
    // Coming back to a tab refreshes the numbers at once.
    const onVisible = () => {
      if (!document.hidden) void beat();
    };

    void beat();
    const timer = setInterval(beat, BEAT_MS);
    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pagehide", leave);
    // A page restored from the back/forward cache counts again.
    window.addEventListener("pageshow", onVisible);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pagehide", leave);
      window.removeEventListener("pageshow", onVisible);
    };
  }, []);
  return null;
}
