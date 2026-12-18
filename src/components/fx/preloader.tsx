"use client";

import { useEffect, useState } from "react";
import { FullLogo } from "@/components/brand/logo";

const SPARKS = Array.from({ length: 12 }, (_, i) => {
  const a = (i / 12) * Math.PI * 2 + (i % 2 ? 0.2 : -0.1);
  const d = 90 + ((i * 37) % 70);
  return { x: Math.round(Math.cos(a) * d), y: Math.round(Math.sin(a) * d), red: i % 3 === 0 };
});

/**
 * First-visit intro built around the owner's AuctionX logo: a blue and a red
 * beam of light streak in and cross into an X, sparks burst from the strike,
 * then the full logo lands with a glow, a shine runs across it while a
 * blue-to-red line fills, and the curtain opens. About 3.3 seconds, once per
 * browser session. It is in the server HTML so the page never flashes
 * first; an inline script in the root layout hides it before paint for
 * returning visitors, reduced motion and automated browsers. It never takes
 * clicks, and a CSS failsafe removes it even without JavaScript.
 */
export function Preloader() {
  const [gone, setGone] = useState(false);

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
    const done = window.setTimeout(() => setGone(true), 3300);
    return () => window.clearTimeout(done);
  }, []);

  if (gone) return null;
  return (
    <div className="pl-root pointer-events-none fixed inset-0 z-[100] overflow-hidden" aria-hidden="true">
      <div className="pl-top absolute inset-x-0 top-0 h-1/2 bg-[#04050b]" />
      <div className="pl-bottom absolute inset-x-0 bottom-0 h-1/2 bg-[#04050b]" />

      <div className="pl-center absolute inset-0 flex items-center justify-center">
        {/* Glow that the logo lands on. */}
        <div className="pl-glow absolute size-[min(80vmin,40rem)] rounded-full bg-[radial-gradient(circle,rgb(37_99_235/0.38),rgb(220_38_38/0.12)_45%,transparent_70%)]" />

        {/* Two beams that cross into the X. */}
        <div className="absolute size-0">
          <span className="pl-beam pl-beam-blue absolute left-1/2 top-1/2 h-[3px] w-[120vmax] rounded-full bg-[linear-gradient(90deg,transparent,#3b82f6_35%,#e0f2fe_50%,#3b82f6_65%,transparent)] shadow-[0_0_24px_6px_rgb(59_130_246/0.6)]" />
          <span className="pl-beam pl-beam-red absolute left-1/2 top-1/2 h-[3px] w-[120vmax] rounded-full bg-[linear-gradient(90deg,transparent,#ef4444_35%,#fee2e2_50%,#ef4444_65%,transparent)] shadow-[0_0_24px_6px_rgb(239_68_68/0.6)]" />
        </div>

        {/* The strike: a flash, a shockwave and sparks. */}
        <span className="pl-flash absolute size-48 rounded-full bg-[radial-gradient(circle,#ffffff,rgb(147_197_253/0.8)_25%,rgb(59_130_246/0.25)_50%,transparent_70%)]" />
        <span className="pl-ring absolute size-40 rounded-full border-2 border-[#60a5fa]" />
        <div className="absolute size-0">
          {SPARKS.map((s, i) => (
            <span
              key={i}
              className={`pl-spark absolute -left-[3px] -top-[3px] size-1.5 rounded-full ${s.red ? "bg-[#f87171] shadow-[0_0_10px_2px_#ef4444]" : "bg-[#bfdbfe] shadow-[0_0_10px_2px_#3b82f6]"}`}
              style={{ ["--sx" as string]: `${s.x}px`, ["--sy" as string]: `${s.y}px` }}
            />
          ))}
        </div>

        {/* The logo, then a shine across it and the loading line. */}
        <div className="pl-logo relative flex flex-col items-center">
          <div className="relative w-[min(78vmin,28rem)]">
            <FullLogo className="w-full" priority />
            <span className="pl-shine absolute inset-0" />
          </div>
          <span className="mt-4 block h-[3px] w-[min(40vmin,12rem)] overflow-hidden rounded-full bg-white/10">
            <span className="pl-bar block h-full w-full origin-left rounded-full bg-[linear-gradient(90deg,#3b82f6,#a855f7,#ef4444)]" />
          </span>
        </div>
      </div>
    </div>
  );
}
