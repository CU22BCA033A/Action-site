"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/i18n/i18n-provider";
import { BLOCK, GAVEL_HANDLE, GAVEL_HEAD, GAVEL_T, INNER, OUTER } from "@/components/brand/logo";

/**
 * First-visit intro, themed on the auction itself: the hexagon draws, then
 * the gavel from the logo strikes its block three times ("Going once",
 * "Going twice", "Sold!") while a bid counter climbs, and the curtain splits
 * away. Shown once per browser session. It is in the server HTML so the page
 * never flashes first; an inline script in the root layout hides it before
 * paint for returning visitors, reduced motion and automated browsers. It
 * never takes clicks, and a CSS failsafe removes it even without JavaScript.
 */
export function Preloader({ brand }: { brand: string }) {
  const t = useT();
  const [gone, setGone] = useState(false);
  const count = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (root.classList.contains("no-intro")) {
      const id = requestAnimationFrame(() => setGone(true));
      return () => cancelAnimationFrame(id);
    }
    try {
      sessionStorage.setItem("intro-seen", "1");
    } catch {
      // Private mode: the intro may show again next time, which is harmless.
    }
    const start = performance.now();
    let raf = 0;
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / 2050);
      const eased = 1 - Math.pow(1 - p, 3);
      if (count.current) count.current.textContent = String(Math.round(eased * 100)).padStart(2, "0");
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const done = window.setTimeout(() => setGone(true), 3200);
    return () => {
      cancelAnimationFrame(raf);
      window.clearTimeout(done);
    };
  }, []);

  if (gone) return null;
  return (
    <div className="pl-root pointer-events-none fixed inset-0 z-[100]" aria-hidden="true">
      <div className="pl-top absolute inset-x-0 top-0 h-1/2 bg-bg" />
      <div className="pl-bottom absolute inset-x-0 bottom-0 h-1/2 bg-bg" />
      <span ref={count} className="pl-center num absolute left-6 top-4 text-5xl font-normal tracking-wider text-[rgb(var(--fg-rgb)/0.9)] md:text-7xl">
        00
      </span>
      <div className="pl-center absolute inset-0 flex flex-col items-center justify-center gap-8">
        <div className="absolute size-[44vmin] rounded-full bg-[radial-gradient(circle,rgb(var(--accent-rgb)/0.22),transparent_70%)]" />
        <svg viewBox="0 0 64 64" className="relative size-[34vmin] overflow-visible">
          <defs>
            <linearGradient id="pl-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#b04dff" />
              <stop offset=".55" stopColor="#6d6ff2" />
              <stop offset="1" stopColor="#3ee6c8" />
            </linearGradient>
            <linearGradient id="pl-m" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor="#ffffff" />
              <stop offset="1" stopColor="#c8d4ea" />
            </linearGradient>
          </defs>
          <path className="pl-fill" d={OUTER} fill="url(#pl-g)" />
          <path className="pl-fill" d={INNER} style={{ fill: "var(--bg)" }} />
          <path className="pl-path" d={OUTER} fill="none" stroke="url(#pl-g)" strokeWidth=".8" pathLength={1} />
          {[0, 1, 2].map((i) => (
            <circle key={i} className={`pl-wave pl-wave-${i}`} cx="31.5" cy="46.8" r="6" fill="none" stroke="#3ee6c8" strokeWidth=".8" />
          ))}
          <path className="pl-block" d={BLOCK} fill="url(#pl-g)" />
          <g className="pl-gavel">
            <g transform={GAVEL_T} fill="url(#pl-m)" dangerouslySetInnerHTML={{ __html: GAVEL_HEAD + GAVEL_HANDLE }} />
          </g>
        </svg>
        <div className="relative grid h-8 place-items-center">
          <span className="pl-call pl-call-0 col-start-1 row-start-1 font-display text-sm uppercase tracking-[0.3em] text-muted">{t("fx.introOnce")}</span>
          <span className="pl-call pl-call-1 col-start-1 row-start-1 font-display text-sm uppercase tracking-[0.3em] text-muted">{t("fx.introTwice")}</span>
          <span className="pl-sold col-start-1 row-start-1 font-display text-xl uppercase tracking-[0.3em] text-sold">{t("fx.introSold")}</span>
        </div>
        {brand ? <span className="pl-name relative font-display text-xs uppercase text-faint">{brand}</span> : null}
      </div>
    </div>
  );
}
