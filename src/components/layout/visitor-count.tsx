"use client";

import { Eye } from "lucide-react";
import { useT } from "@/components/i18n/i18n-provider";
import { formatPoints } from "@/lib/format";
import { usePresenceCounts } from "./presence";

/** Real numbers from the database: tabs open on the site right now and every browser that has ever visited. */
export function VisitorCount({ className = "" }: { className?: string }) {
  const t = useT();
  const counts = usePresenceCounts();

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
