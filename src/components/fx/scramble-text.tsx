"use client";

import { useEffect, useRef } from "react";

const GLYPHS = "!<>-_\\/[]{}=+*^?#%&$@";
// Only Latin text is scrambled; Kannada and Devanagari letters join with
// marks, so swapping single characters would break them.
const LATIN_ONLY = /^[\u0000-\u024f\u2000-\u206f\u20b9·]*$/;

type Props = {
  text: string;
  className?: string;
  as?: "span" | "h1" | "h2" | "h3" | "p";
  /** Milliseconds per character. */
  speed?: number;
  delay?: number;
  trigger?: "view" | "hover" | "mount";
  id?: string;
};

/**
 * Decodes text from random glyphs into the final words, left to right
 * (portfolio site ScrambleText). The real text never leaves the page: it is
 * hidden for the moment the glyph layer plays, so screen readers, search,
 * copy and tests always read the true words.
 */
export function ScrambleText({ text, className = "", as: Tag = "span", speed = 28, delay = 0, trigger = "view", id }: Props) {
  const ref = useRef<HTMLElement>(null);
  const layer = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    const el = ref.current;
    const fx = layer.current;
    if (!el || !fx || !LATIN_ONLY.test(text)) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let timer = 0;
    const stop = () => {
      cancelAnimationFrame(raf);
      fx.textContent = "";
      el.removeAttribute("data-active");
    };
    const run = () => {
      cancelAnimationFrame(raf);
      el.setAttribute("data-active", "");
      const start = performance.now();
      const total = text.length * speed + 300;
      const tick = (now: number) => {
        const revealed = Math.floor(((now - start) / total) * text.length * 1.15);
        let out = "";
        for (let i = 0; i < text.length; i++) {
          const ch = text[i];
          if (ch === " " || i < revealed) out += ch;
          else if (i < revealed + 10) out += GLYPHS[(Math.random() * GLYPHS.length) | 0];
          else out += "\u00a0";
        }
        fx.textContent = out;
        if (revealed < text.length) raf = requestAnimationFrame(tick);
        else stop();
      };
      raf = requestAnimationFrame(tick);
    };
    const later = () => {
      window.clearTimeout(timer);
      if (delay) timer = window.setTimeout(run, delay);
      else run();
    };

    if (trigger === "mount") {
      later();
      return () => {
        window.clearTimeout(timer);
        stop();
      };
    }
    if (trigger === "hover") {
      const host = el.closest("a,button") ?? el;
      host.addEventListener("mouseenter", run);
      return () => {
        host.removeEventListener("mouseenter", run);
        stop();
      };
    }
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          io.disconnect();
          later();
        }
      },
      { threshold: 0.3 },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      window.clearTimeout(timer);
      stop();
    };
  }, [text, speed, delay, trigger]);

  return (
    <Tag ref={ref as never} id={id} className={`scramble ${className}`}>
      <span className="scramble-real">{text}</span>
      <span ref={layer} className="scramble-fx" aria-hidden="true" />
    </Tag>
  );
}
