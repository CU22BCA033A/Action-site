/**
 * AuctionX brand. The mark is the faceted hexagonal prism from the owner's
 * portfolio site (CU22BCA033A/my-site), in violet, indigo and teal. It is
 * plain shapes, so it stays sharp from a 16px favicon to the projector screen.
 * The wordmark is set in the wide display face, letter-spaced, like the
 * portfolio site's logo text.
 */

const OUTER = "M32 3 57 17.5v29L32 61 7 46.5v-29L32 3Z";
const INNER = "M32 16 45 23.5v17L32 48 19 40.5v-17L32 16Z";
const FACETS = "M32 16v32M19 23.5l26 17M45 23.5l-26 17";

/** The mark as a standalone SVG string (favicons, share images). `bg` paints a square behind it. */
export const logoSvg = (_accent?: string, ink = "#07070d", bg?: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
  `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b04dff"/><stop offset=".55" stop-color="#6d6ff2"/><stop offset="1" stop-color="#3ee6c8"/></linearGradient></defs>` +
  (bg ? `<rect width="64" height="64" fill="${bg}"/>` : "") +
  `<path d="${OUTER}" fill="url(#g)"/><path d="${INNER}" fill="${ink}" opacity=".9"/>` +
  `<path d="${FACETS}" stroke="#fff" stroke-opacity=".25" stroke-width="1.2"/></svg>`;

/** Hex mark. `filled={false}` draws it as an outline (back-to-top button). */
export function HexMark({ className = "size-8", filled = true, title }: { className?: string; filled?: boolean; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <defs>
        <linearGradient id={filled ? "hex-g" : "hex-g-line"} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b04dff" />
          <stop offset=".55" stopColor="#6d6ff2" />
          <stop offset="1" stopColor="#3ee6c8" />
        </linearGradient>
      </defs>
      {filled ? (
        <>
          <path d={OUTER} fill="url(#hex-g)" />
          <path d={INNER} style={{ fill: "var(--bg)" }} opacity={0.9} />
          <path d={FACETS} stroke="var(--text)" strokeOpacity={0.18} strokeWidth="1.2" />
        </>
      ) : (
        <>
          <path d={OUTER} fill="none" stroke="url(#hex-g-line)" strokeWidth="2" />
          <path d={INNER} fill="none" stroke="url(#hex-g-line)" strokeWidth="2" />
          <path d={FACETS} stroke="url(#hex-g-line)" strokeWidth="1.2" />
        </>
      )}
    </svg>
  );
}

export function LogoMark({ className = "size-8", title }: { className?: string; title?: string }) {
  return <HexMark className={className} title={title} />;
}

/** Wide, letter-spaced brand name, as in the portfolio site's logo. */
export function Wordmark({ brand, className = "" }: { brand: string; className?: string }) {
  return <span className={`wordmark inline-block leading-none ${className}`}>{brand}</span>;
}
