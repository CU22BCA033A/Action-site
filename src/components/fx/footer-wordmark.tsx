"use client";

import { useRef } from "react";

/**
 * The brand name scrolling endlessly in outlined giant letters, with a
 * filled copy revealed under the mouse (portfolio site Footer). Decorative:
 * the brand is already named in the footer for screen readers.
 */
export function FooterWordmark({ brand }: { brand: string }) {
  const box = useRef<HTMLDivElement>(null);
  if (!brand) return null;
  const onMove = (e: React.PointerEvent) => {
    const el = box.current;
    if (!el || e.pointerType !== "mouse") return;
    const r = el.getBoundingClientRect();
    el.style.setProperty("--mx", `${e.clientX - r.left}px`);
    el.style.setProperty("--my", `${e.clientY - r.top}px`);
  };
  return (
    <div ref={box} onPointerMove={onMove} className="relative select-none overflow-hidden px-4 [--mx:-999px] [--my:-999px]" aria-hidden="true">
      <Track brand={brand} outline />
      <div className="pointer-events-none absolute inset-0 overflow-hidden px-4 text-[rgb(var(--fg-rgb)/0.8)] [mask-image:radial-gradient(240px_circle_at_var(--mx)_var(--my),#000,transparent)]">
        <Track brand={brand} />
      </div>
    </div>
  );
}

function Track({ brand, outline = false }: { brand: string; outline?: boolean }) {
  return (
    <div className="footer-marquee flex w-max">
      {[0, 1, 2, 3].map((i) => (
        <span key={i} className={`flex shrink-0 items-center whitespace-nowrap font-display text-[12vw] uppercase leading-none tracking-[0.04em] md:text-[9vw] ${outline ? "outline-text" : ""}`}>
          {brand}
          <span className="mx-[4vw] text-[0.35em] text-[color-mix(in_srgb,var(--teal)_70%,transparent)]">
            <svg viewBox="0 0 24 24" className="size-[1em]" fill="currentColor">
              <path d="M12 0 14.6 9.4 24 12l-9.4 2.6L12 24l-2.6-9.4L0 12l9.4-2.6Z" />
            </svg>
          </span>
        </span>
      ))}
    </div>
  );
}
