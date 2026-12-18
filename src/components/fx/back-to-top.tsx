"use client";

import { useEffect, useRef, useState } from "react";
import { useT } from "@/components/i18n/i18n-provider";
import { HexMark } from "@/components/brand/logo";

/** Floating round button with a scroll-progress ring (portfolio site BackToTop). */
export function BackToTop() {
  const t = useT();
  const circle = useRef<SVGCircleElement>(null);
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let ticking = false;
    const update = () => {
      ticking = false;
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const p = max > 0 ? window.scrollY / max : 0;
      circle.current?.style.setProperty("stroke-dashoffset", String(1 - p));
      setVisible(window.scrollY > 400);
    };
    const on = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  const label = t("fx.backToTop");
  return (
    <button
      type="button"
      onClick={() => window.scrollTo({ top: 0, behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" })}
      className={`fixed bottom-5 right-5 z-40 grid size-12 place-items-center rounded-full border border-line bg-[color-mix(in_srgb,var(--bg)_88%,transparent)] transition-[opacity,transform] duration-500 motion-safe:hover:scale-110 ${visible ? "opacity-100" : "pointer-events-none translate-y-4 opacity-0"}`}
      aria-label={label}
      title={label}
      tabIndex={visible ? 0 : -1}
      aria-hidden={visible ? undefined : true}
    >
      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 48 48" aria-hidden="true">
        <defs>
          <linearGradient id="btt-ring">
            <stop offset="0" stopColor="var(--accent)" />
            <stop offset="1" stopColor="var(--teal)" />
          </linearGradient>
        </defs>
        <circle ref={circle} cx="24" cy="24" r="22.5" fill="none" stroke="url(#btt-ring)" strokeWidth="1.5" pathLength={1} strokeDasharray="1" strokeDashoffset="1" />
      </svg>
      <HexMark className="size-5" filled={false} />
    </button>
  );
}
