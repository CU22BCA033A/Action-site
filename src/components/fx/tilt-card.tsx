"use client";

import { useRef } from "react";

/**
 * 3D tilt on hover with a light spot under the pointer (portfolio site
 * TiltCard). Mouse only; touch and keyboard users get the plain card, and
 * reduced motion turns the tilt off. Pointer moves are batched to one update
 * per frame, and the card's size is read once per hover, so moving the mouse
 * never forces extra layout work.
 */
export function TiltCard({ children, className = "", max = 8 }: { children: React.ReactNode; className?: string; max?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const state = useRef<{ rect: DOMRect | null; x: number; y: number; raf: number; still: boolean }>({ rect: null, x: 0.5, y: 0.5, raf: 0, still: false });
  const paint = () => {
    const el = ref.current;
    const s = state.current;
    s.raf = 0;
    if (!el) return;
    el.style.setProperty("--x", `${s.x * 100}%`);
    el.style.setProperty("--y", `${s.y * 100}%`);
    if (!s.still) el.style.transform = `perspective(900px) rotateX(${(0.5 - s.y) * max}deg) rotateY(${(s.x - 0.5) * max}deg)`;
  };
  const enter = (e: React.PointerEvent) => {
    if (e.pointerType !== "mouse" || !ref.current) return;
    state.current.rect = ref.current.getBoundingClientRect();
    state.current.still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  };
  const move = (e: React.PointerEvent) => {
    const s = state.current;
    if (e.pointerType !== "mouse" || !ref.current) return;
    const r = s.rect ?? (s.rect = ref.current.getBoundingClientRect());
    s.x = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
    s.y = Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
    if (!s.raf) s.raf = requestAnimationFrame(paint);
  };
  const leave = () => {
    const s = state.current;
    cancelAnimationFrame(s.raf);
    s.raf = 0;
    s.rect = null;
    if (ref.current) ref.current.style.transform = "";
  };
  return (
    <div ref={ref} onPointerEnter={enter} onPointerMove={move} onPointerLeave={leave} className={`tilt relative ${className}`}>
      <div className="tilt-spot" aria-hidden="true" />
      {children}
    </div>
  );
}
