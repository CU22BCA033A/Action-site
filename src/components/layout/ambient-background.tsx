"use client";

import { useEffect, useRef } from "react";

/**
 * Fixed ambient layer from the owner's portfolio-site design: two slow
 * drifting colour glows (gold and royal blue), a faint twinkling star field
 * and thin hairlines down both sides. Decorative and hidden from assistive
 * technology. Under prefers-reduced-motion the stars are drawn once and the
 * glows stay still.
 */
export function AmbientBackground() {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = canvas.current;
    const ctx = c?.getContext("2d");
    if (!c || !ctx) return;
    let w = 0;
    let h = 0;
    let raf = 0;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const stars = Array.from({ length: 70 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.1 + 0.25, p: Math.random() * Math.PI * 2, s: 0.4 + Math.random() }));
    const resize = () => {
      w = c.width = Math.round(window.innerWidth * dpr);
      h = c.height = Math.round(window.innerHeight * dpr);
    };
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let last = 0;
    const draw = (t: number) => {
      // About 30 frames a second is plenty for a slow twinkle and saves battery.
      if (!reduce && t - last < 33) {
        raf = requestAnimationFrame(draw);
        return;
      }
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const a = reduce ? 0.45 : 0.2 + 0.8 * Math.abs(Math.sin(t * 0.0005 * s.s + s.p));
        ctx.fillStyle = `rgba(255, 236, 200, ${a * 0.55})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reduce && !document.hidden) raf = requestAnimationFrame(draw);
    };
    const onVisible = () => {
      if (!document.hidden && !reduce) {
        cancelAnimationFrame(raf);
        raf = requestAnimationFrame(draw);
      }
    };
    resize();
    raf = requestAnimationFrame(draw);
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, []);
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="ambient-glow -left-[20vw] top-[30vh] h-[60vh] w-[60vw] bg-[color-mix(in_srgb,var(--royal)_14%,transparent)]" />
      <div className="ambient-glow -right-[15vw] top-[60vh] h-[50vh] w-[50vw] bg-[color-mix(in_srgb,var(--accent)_10%,transparent)] [animation-delay:-6s]" />
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-y-0 left-6 hidden w-px bg-gradient-to-b from-transparent via-[color-mix(in_srgb,var(--text)_6%,transparent)] to-transparent md:block" />
      <div className="absolute inset-y-0 right-6 hidden w-px bg-gradient-to-b from-transparent via-[color-mix(in_srgb,var(--text)_6%,transparent)] to-transparent md:block" />
    </div>
  );
}
