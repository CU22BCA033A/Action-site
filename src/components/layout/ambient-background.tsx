"use client";

import { useEffect, useRef } from "react";

/**
 * Fixed ambient layer from the owner's portfolio site: static colour glows
 * (plain gradients, no blur filter, so scrolling never repaints them), a
 * twinkling star field and thin hairlines down both sides. The canvas draws
 * at about 30 frames a second, stops in a hidden tab, and under reduced
 * motion is drawn once. Decorative and hidden from assistive technology.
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
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    const stars = Array.from({ length: 90 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 1.1 + 0.2, p: Math.random() * Math.PI * 2, s: 0.4 + Math.random() }));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    let rgb = "210,220,255";
    const readTheme = () => {
      rgb = getComputedStyle(document.documentElement).getPropertyValue("--star-rgb").trim().split(/\s+/).join(",") || rgb;
    };
    let last = 0;
    const draw = (t: number) => {
      raf = 0;
      if (document.hidden) return;
      if (!reduce && t - last < 33) {
        raf = requestAnimationFrame(draw);
        return;
      }
      last = t;
      ctx.clearRect(0, 0, w, h);
      for (const s of stars) {
        const a = reduce ? 0.5 : 0.25 + 0.75 * Math.abs(Math.sin(t * 0.0006 * s.s + s.p));
        ctx.fillStyle = `rgba(${rgb},${a * 0.7})`;
        ctx.beginPath();
        ctx.arc(s.x * w, s.y * h, s.r * dpr, 0, Math.PI * 2);
        ctx.fill();
      }
      if (!reduce) raf = requestAnimationFrame(draw);
    };
    const kick = () => {
      if (!raf) raf = requestAnimationFrame(draw);
    };
    const resize = () => {
      w = c.width = Math.round(window.innerWidth * dpr);
      h = c.height = Math.round(window.innerHeight * dpr);
      kick();
    };
    const onTheme = () => {
      readTheme();
      kick();
    };
    readTheme();
    resize();
    const mo = new MutationObserver(onTheme);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    window.addEventListener("resize", resize);
    document.addEventListener("visibilitychange", kick);
    return () => {
      cancelAnimationFrame(raf);
      mo.disconnect();
      window.removeEventListener("resize", resize);
      document.removeEventListener("visibilitychange", kick);
    };
  }, []);
  return (
    <div className="pointer-events-none fixed inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 [background:radial-gradient(40vw_35vh_at_10%_55%,rgb(var(--accent-rgb)/0.10),transparent_70%),radial-gradient(35vw_30vh_at_95%_85%,rgb(176_77_255/0.08),transparent_70%)]" />
      <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
      <div className="absolute inset-y-0 left-6 hidden w-px bg-gradient-to-b from-transparent via-[rgb(var(--fg-rgb)/0.05)] to-transparent md:block" />
      <div className="absolute inset-y-0 right-6 hidden w-px bg-gradient-to-b from-transparent via-[rgb(var(--fg-rgb)/0.05)] to-transparent md:block" />
    </div>
  );
}
