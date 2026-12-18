"use client";

import { Eye } from "lucide-react";
import { useEffect, useState } from "react";
import { useT } from "@/components/i18n/i18n-provider";
import { formatPoints } from "@/lib/format";

type Counts = { total: number; live: number };

const KEY = "ax-visitor-id";
const BEAT_MS = 30_000;

/** The browser's random id. Kept in localStorage; a private window gets a fresh one. */
function visitorId(): string {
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
 * Real numbers from the database: browsers on the site right now and every
 * browser that has ever visited. Heartbeats stop while the tab is hidden.
 */
export function VisitorCount({ className = "" }: { className?: string }) {
  const t = useT();
  const [counts, setCounts] = useState<Counts | null>(null);

  useEffect(() => {
    // Automated browsers (tests, crawlers driven by WebDriver) read the numbers without being counted.
    const counted = !navigator.webdriver;
    const id = counted ? visitorId() : "";
    let timer: ReturnType<typeof setInterval> | undefined;
    let alive = true;

    const beat = async () => {
      try {
        const res = await fetch("/api/visitors", counted
          ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id }), cache: "no-store" }
          : { cache: "no-store" });
        if (!res.ok) return;
        const data = (await res.json()) as Partial<Counts>;
        if (alive && typeof data.total === "number" && typeof data.live === "number") setCounts({ total: data.total, live: data.live });
      } catch {
        /* offline: keep the last numbers */
      }
    };
    const start = () => {
      void beat();
      clearInterval(timer);
      timer = setInterval(beat, BEAT_MS);
    };
    const onVisibility = () => (document.hidden ? clearInterval(timer) : start());

    if (!document.hidden) start();
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      alive = false;
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  if (!counts) return null;
  const live = formatPoints(counts.live);
  const total = formatPoints(counts.total);
  return (
    <p
      className={`inline-flex h-9 shrink-0 items-center gap-2 whitespace-nowrap rounded-full border border-line px-2.5 text-[0.7rem] leading-none text-muted ${className}`}
      title={t("fx.visitorsLabel", { live, total })}
    >
      <span className="sr-only">{t("fx.visitorsLabel", { live, total })}</span>
      <span className="inline-flex items-center gap-1.5" aria-hidden="true">
        <span className="relative flex size-2">
          <span className="visitor-ping absolute inset-0 rounded-full bg-sold" />
          <span className="relative size-2 rounded-full bg-sold" />
        </span>
        <span className="font-num font-semibold tabular-nums text-text">{live}</span>
        <span className="hidden uppercase tracking-[0.12em] text-faint sm:inline xl:hidden">{t("fx.visitorsLive")}</span>
      </span>
      <span className="h-3.5 w-px bg-line-strong" aria-hidden="true" />
      <span className="inline-flex items-center gap-1.5" aria-hidden="true">
        <Eye className="size-3.5 text-faint" />
        <span className="font-num font-semibold tabular-nums text-text">{total}</span>
        <span className="hidden uppercase tracking-[0.12em] text-faint">{t("fx.visitorsTotal")}</span>
      </span>
    </p>
  );
}
