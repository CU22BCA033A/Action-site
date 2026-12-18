"use client";

import { useEffect, useRef, useState } from "react";

const TILES = Array.from({ length: 48 }, (_, i) => ({ o: ((i * 37) % 50) / 100, t: ((i * 53) % 96) / 100 }));
const PATHS = ["M32 3 57 17.5v29L32 61 7 46.5v-29L32 3Z", "M32 16 45 23.5v17L32 48 19 40.5v-17L32 16Z", "M32 16v32M19 23.5l26 17M45 23.5l-26 17"];

/**
 * First-visit intro from the portfolio site: a counter runs to 100, tiles
 * flicker, the hex mark draws itself, then the curtain splits away. Shown
 * once per browser session. It is in the server HTML so the page never
 * flashes first; an inline script in the root layout hides it before paint
 * for returning visitors, reduced motion and automated browsers. It never
 * takes clicks, and a CSS failsafe removes it even without JavaScript.
 */
export function Preloader({ brand }: { brand: string }) {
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
      const p = Math.min(1, (now - start) / 1900);
      const eased = p < 0.5 ? 2 * p * p : 1 - Math.pow(-2 * p + 2, 2) / 2;
      if (count.current) count.current.textContent = String(Math.round(eased * 100)).padStart(2, "0");
      if (p < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    const done = window.setTimeout(() => setGone(true), 3000);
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
      <div className="absolute left-0 top-0 grid h-full w-[8vw] grid-cols-2 opacity-60">
        {TILES.map((tile, i) => (
          <span key={i} className="pl-tile border border-[rgb(var(--fg-rgb)/0.05)] bg-[rgb(var(--accent-rgb)/0.2)]" style={{ ["--o" as string]: tile.o, ["--t" as string]: `${tile.t}s` }} />
        ))}
      </div>
      <span ref={count} className="pl-center num absolute left-6 top-4 text-5xl font-normal tracking-wider text-[rgb(var(--fg-rgb)/0.9)] md:text-7xl">
        00
      </span>
      <div className="pl-center absolute inset-0 flex flex-col items-center justify-center gap-10">
        <div className="absolute size-[40vmin] rounded-full bg-[radial-gradient(circle,rgb(var(--accent-rgb)/0.22),transparent_70%)]" />
        <svg viewBox="0 0 64 64" className="relative size-[34vmin]">
          <defs>
            <linearGradient id="pl-g" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="#b04dff" />
              <stop offset=".55" stopColor="#6d6ff2" />
              <stop offset="1" stopColor="#3ee6c8" />
            </linearGradient>
          </defs>
          <path className="pl-fill" d={PATHS[0]} fill="url(#pl-g)" fillOpacity=".12" />
          {PATHS.map((d) => (
            <path key={d} className="pl-path" d={d} fill="none" stroke="url(#pl-g)" strokeWidth=".6" pathLength={1} />
          ))}
        </svg>
        {brand ? <span className="pl-name relative font-display text-xs uppercase text-muted">{brand}</span> : null}
      </div>
    </div>
  );
}
