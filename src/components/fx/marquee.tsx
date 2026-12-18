/** Endless horizontal ticker with faded edges; pauses on hover (portfolio site Marquee). */
export function Marquee({ items, speed = 40, reverse = false, label }: { items: string[]; speed?: number; reverse?: boolean; label?: string }) {
  if (!items.length) return null;
  // Repeat short lists so one copy is always wider than the screen.
  const base = Array.from({ length: Math.max(1, Math.ceil(8 / items.length)) }, () => items).flat();
  const row = [...base, ...base];
  return (
    <div className="marquee relative overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_12%,#000_88%,transparent)]">
      {label ? <p className="sr-only">{label}</p> : null}
      <div className="marquee-track flex w-max gap-14 py-4" aria-hidden="true" style={{ ["--marquee-speed" as string]: `${speed}s`, animationDirection: reverse ? "reverse" : "normal" }}>
        {row.map((t, i) => (
          <span key={i} className="whitespace-nowrap font-display text-sm uppercase tracking-[0.25em] text-[rgb(var(--fg-rgb)/0.5)] transition-colors hover:text-text">
            {t}
          </span>
        ))}
      </div>
    </div>
  );
}
