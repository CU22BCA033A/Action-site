"use client";

import { useEffect, useRef } from "react";

/**
 * Dot and lagging ring cursor (portfolio site Cursor). Fine pointers only,
 * never under reduced motion. The ring grows over anything clickable. The
 * native cursor is hidden only after the custom one is running, and text
 * fields keep their caret.
 */
export function Cursor() {
  const dot = useRef<HTMLDivElement>(null);
  const ring = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!window.matchMedia("(pointer: fine)").matches || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const root = document.documentElement;
    const pos = { x: -100, y: -100 };
    const r = { x: -100, y: -100 };
    let hover = false;
    let down = false;
    let raf = 0;
    let shown = false;
    const loop = () => {
      r.x += (pos.x - r.x) * 0.18;
      r.y += (pos.y - r.y) * 0.18;
      if (dot.current) dot.current.style.transform = `translate3d(${pos.x}px,${pos.y}px,0) translate(-50%,-50%)`;
      if (ring.current) {
        const s = (hover ? 1.8 : 1) * (down ? 0.8 : 1);
        ring.current.style.transform = `translate3d(${r.x}px,${r.y}px,0) translate(-50%,-50%) scale(${s})`;
        ring.current.style.borderColor = hover ? "rgb(62 230 200 / 0.8)" : "rgb(var(--fg-rgb) / 0.35)";
      }
      // Sleep once the ring has caught up; the next move wakes it.
      raf = Math.abs(pos.x - r.x) + Math.abs(pos.y - r.y) > 0.3 ? requestAnimationFrame(loop) : 0;
    };
    const wake = () => {
      if (!raf) raf = requestAnimationFrame(loop);
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      pos.x = e.clientX;
      pos.y = e.clientY;
      hover = Boolean((e.target as Element | null)?.closest?.("a,button,[role='button'],summary,label,select,[data-cursor]"));
      if (!shown) {
        shown = true;
        r.x = pos.x;
        r.y = pos.y;
        root.classList.add("has-cursor");
        dot.current?.removeAttribute("hidden");
        ring.current?.removeAttribute("hidden");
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
      wake();
    };
    window.addEventListener("pointermove", move, { passive: true });
    window.addEventListener("pointerdown", dn, { passive: true });
    window.addEventListener("pointerup", up, { passive: true });
    document.documentElement.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(raf);
      root.classList.remove("has-cursor");
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerdown", dn);
      window.removeEventListener("pointerup", up);
      document.documentElement.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <>
      <div ref={ring} hidden className="pointer-events-none fixed left-0 top-0 z-[90] size-9 rounded-full border transition-[border-color] duration-300" aria-hidden="true" />
      <div ref={dot} hidden className="pointer-events-none fixed left-0 top-0 z-[91] size-1.5 rounded-full bg-teal mix-blend-difference" aria-hidden="true" />
    </>
  );
}
