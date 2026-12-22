"use client";

import { Check, Loader2, TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useI18n } from "@/components/i18n/i18n-provider";

type State = "idle" | "busy" | "done" | "error";

/**
 * A download link that shows it heard the click. PDFs and images take a few
 * seconds to build on the server, so the file is fetched here while a
 * "Downloading" popup shows, and further clicks are ignored until it is
 * saved. Without JavaScript it is a plain download link.
 */
export function DownloadLink({ href, className = "", children, fallbackName = "download" }: { href: string; className?: string; children: React.ReactNode; fallbackName?: string }) {
  const { t } = useI18n();
  const [state, setState] = useState<State>("idle");
  const busy = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  async function onClick(e: React.MouseEvent<HTMLAnchorElement>) {
    if (e.ctrlKey || e.metaKey || e.shiftKey || e.button !== 0) return;
    e.preventDefault();
    if (busy.current) return;
    busy.current = true;
    if (timer.current) clearTimeout(timer.current);
    setState("busy");
    try {
      const res = await fetch(href, { cache: "no-store" });
      if (!res.ok) throw new Error(String(res.status));
      const blob = await res.blob();
      const name = /filename="?([^";]+)"?/i.exec(res.headers.get("Content-Disposition") ?? "")?.[1] ?? fallbackName;
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = name;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 10_000);
      setState("done");
    } catch {
      setState("error");
    } finally {
      busy.current = false;
      timer.current = setTimeout(() => setState("idle"), 3500);
    }
  }

  const toast =
    state === "idle" || typeof document === "undefined"
      ? null
      : createPortal(
          <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[95] flex justify-center px-4">
            <p
              role={state === "error" ? "alert" : "status"}
              className={`pointer-events-auto flex max-w-sm items-center gap-3 rounded-full border px-5 py-3 text-sm font-bold shadow-[0_18px_40px_-12px_rgb(0_0_0/0.6)] ${state === "error" ? "border-danger bg-surface text-danger" : state === "done" ? "border-sold bg-surface text-remaining" : "border-line-strong bg-surface text-text"}`}
            >
              {state === "busy" ? <Loader2 className="size-5 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : state === "done" ? <Check className="size-5 shrink-0" aria-hidden="true" /> : <TriangleAlert className="size-5 shrink-0" aria-hidden="true" />}
              {state === "busy" ? t("common.downloading") : state === "done" ? t("common.downloadDone") : t("common.downloadFailed")}
            </p>
          </div>,
          document.body,
        );

  return (
    <>
      <a href={href} download onClick={onClick} aria-disabled={state === "busy" || undefined} aria-busy={state === "busy" || undefined} className={`${className} ${state === "busy" ? "cursor-progress opacity-80 [&>svg:not(.animate-spin)]:hidden" : ""}`}>
        {state === "busy" ? <Loader2 className="size-4 shrink-0 animate-spin motion-reduce:animate-none" aria-hidden="true" /> : null}
        {children}
      </a>
      {toast}
    </>
  );
}
