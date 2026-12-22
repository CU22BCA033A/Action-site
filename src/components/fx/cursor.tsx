"use client";

import { useEffect, useRef } from "react";

/**
 * A soft ring that follows the pointer (portfolio site Cursor). Fine
 * pointers only, never under reduced motion. The system cursor always stays
 * visible, so pointing has no lag at all; the ring is only an accent. It
 * moves with transforms only (no blend modes, no per-frame colour changes)
 * and sleeps as soon as it has caught up.
 */
export function Cursor() {
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const el = ring.current;
    if (!el) return;
    const pos = { x: -100, y: -100 };
    const r = { x: -100, y: -100 };
    let hover = false;
    let down = false;
    let lastTarget: EventTarget | null = null;
    let raf = 0;
    let shown = false;
    const paint = () => {
      const s = (hover ? 1.6 : 1) * (down ? 0.85 : 1);
      el.style.transform = `translate3d(${r.x}px,${r.y}px,0) translate(-50%,-50%) scale(${s})`;
    };
    const loop = () => {
      r.x += (pos.x - r.x) * 0.38;
      r.y += (pos.y - r.y) * 0.38;
      paint();
      raf = Math.abs(pos.x - r.x) + Math.abs(pos.y - r.y) > 0.2 ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pos.x = e.clientX;
      pos.y = e.clientY;
      // Only look up what is under the pointer when the target changes.
      if (e.target !== lastTarget) {
        lastTarget = e.target;
        const next = Boolean((e.target as Element | null)?.closest?.("a,button,[role='button'],summary,label,select,[data-cursor]"));
        if (next !== hover) {
          hover = next;
          el.dataset.hover = next ? "1" : "";
        }
      }
      if (!shown) {
        shown = true;
        r.x = pos.x;
        r.y = pos.y;
        el.removeAttribute("hidden");
      }
      wake();
    };
    const dn = () => {
      down = true;
      wake();
    };
    const up = () => {
      down = false;
      wake();
    };
    const leave = () => {
      pos.x = r.x = -100;
      pos.y = r.y = -100;
      paint();
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", dn, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", dn);
      window.removeEventListener("pointerup", up);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <div
      ref={ring}
      hidden
      className="pointer-events-none fixed left-0 top-0 z-[90] size-8 rounded-full border border-[rgb(var(--fg-rgb)/0.3)] transition-[border-color] duration-200 will-change-transform data-[hover=1]:border-[rgb(62_230_200/0.8)]"
      aria-hidden="true"
    />
  );
}
