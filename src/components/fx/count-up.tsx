"use client";

import { useEffect, useRef } from "react";
import { formatPoints } from "@/lib/format";

/**
 * Counts a real figure up from zero when it scrolls into view (portfolio
 * site Stats). The final value is rendered on the server, so it is right
 * without JavaScript and for screen readers; only the animation is client side.
 */
export function CountUp({ value, format, className = "" }: { value: number; format?: "points" | "plain"; className?: string }) {
  const ref = useRef<HTMLSpanElement>(null);
  const fmt = (n: number) => (format === "points" ? formatPoints(n) : String(n));
  const final = fmt(value);
  useEffect(() => {
    const el = ref.current;
    if (!el || value <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        io.disconnect();
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min(1, (now - start) / 1600);
          const eased = 1 - Math.pow(1 - p, 3);
          el.textContent = fmt(Math.round(value * eased));
          if (p < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { threshold: 0.4 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
      el.textContent = final;
    };
    // fmt depends only on format
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, format, final]);
  return (
    <span ref={ref} className={className}>
      {final}
    </span>
  );
}
