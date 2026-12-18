"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";

/**
 * Arms the scroll reveals: every [data-reveal] block fades its children in
 * once, the first time it scrolls into view (portfolio site Reveal). Native
 * scrolling throughout; nothing here listens to scroll events.
 */
export function FxBoot() {
  const pathname = usePathname();
  useEffect(() => {
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.classList.add("is-in");
            io.unobserve(e.target);
          }
        }
      },
      { rootMargin: "0px 0px -12% 0px" },
    );
    const scan = () => {
      // observe() ignores elements it already watches, so rescanning is cheap.
      document.querySelectorAll<HTMLElement>("[data-reveal]:not(.is-in)").forEach((el) => {
        Array.from(el.children).forEach((c, i) => (c as HTMLElement).style.setProperty("--i", String(Math.min(i, 8))));
        io.observe(el);
      });
    };
    scan();
    // Streamed sections arrive after the first paint.
    let queued = 0;
    const mo = new MutationObserver(() => {
      if (!queued) queued = requestAnimationFrame(() => {
        queued = 0;
        scan();
      });
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      io.disconnect();
      mo.disconnect();
      cancelAnimationFrame(queued);
    };
  }, [pathname]);
  return null;
}
