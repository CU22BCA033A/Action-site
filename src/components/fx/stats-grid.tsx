"use client";

import { CountUp } from "./count-up";

/**
 * Grid of real figures that count up when scrolled into view, each cell lit
 * under the mouse (portfolio site Stats). Only live numbers from the
 * database are passed in; nothing here is invented.
 */
export function StatsGrid({ stats }: { stats: { label: string; value: number; points?: boolean }[] }) {
  const onMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    e.currentTarget.style.setProperty("--x", `${e.clientX - r.left}px`);
    e.currentTarget.style.setProperty("--y", `${e.clientY - r.top}px`);
  };
  return (
    <dl data-reveal className="grid grid-cols-2 border-l border-t border-line md:grid-cols-4">
      {stats.map((s) => (
        <div key={s.label} onPointerMove={onMove} className="dot-grid group relative flex min-h-36 flex-col-reverse justify-start overflow-hidden border-b border-r border-line p-5 md:min-h-44">
          <div className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100 [background:radial-gradient(260px_circle_at_var(--x)_var(--y),rgb(var(--accent-rgb)/0.25),transparent_70%)]" aria-hidden="true" />
          <dt className="relative mt-2 font-display text-[0.58rem] uppercase leading-relaxed tracking-[0.18em] text-[rgb(var(--fg-rgb)/0.7)]">{s.label}</dt>
          <dd className="relative num text-4xl font-normal md:text-5xl">
            <CountUp value={s.value} format={s.points ? "points" : "plain"} />
          </dd>
        </div>
      ))}
    </dl>
  );
}
