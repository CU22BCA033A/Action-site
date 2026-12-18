/**
 * AuctionX brand. The mark is the portfolio site's hexagon (CU22BCA033A/my-site)
 * in violet, indigo and teal, with a gavel striking its block inside, so it
 * says "auction" at a glance. Plain shapes, sharp from a 16px favicon to the
 * projector screen.
 * The wordmark is set in the wide display face, letter-spaced, like the
 * portfolio site's logo text.
 */

export const OUTER = "M32 2.5 58 17.5v29L32 61.5 6 46.5v-29Z";
export const INNER = "M32 9.5 52 21v22L32 54.5 12 43V21Z";
// Gavel, tilted as it strikes: head with two caps, handle, and the sound block.
export const GAVEL_HEAD = '<rect x="-10" y="-4.5" width="20" height="9" rx="2"/><rect x="-12.5" y="-6.5" width="4.5" height="13" rx="1.6"/><rect x="8" y="-6.5" width="4.5" height="13" rx="1.6"/>';
export const GAVEL_HANDLE = '<rect x="-1.7" y="-25" width="3.4" height="21" rx="1.7"/>';
export const GAVEL_T = "translate(28 35) rotate(35)";
export const BLOCK = "M21 44.5h21a1.7 1.7 0 0 1 1.7 1.7v1.1a1.7 1.7 0 0 1-1.7 1.7H21a1.7 1.7 0 0 1-1.7-1.7v-1.1a1.7 1.7 0 0 1 1.7-1.7Z";
export const STRIKE = "M40.5 39.5l3.6-2.6M42 42.8h4.4M17.5 38.5l-2.8-2.4";

/** The mark as a standalone SVG string (favicons, share images). `bg` paints a square behind it. */
export const logoSvg = (_accent?: string, ink = "#07070d", bg?: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">` +
  `<defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b04dff"/><stop offset=".55" stop-color="#6d6ff2"/><stop offset="1" stop-color="#3ee6c8"/></linearGradient>` +
  `<linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#c8d4ea"/></linearGradient></defs>` +
  (bg ? `<rect width="64" height="64" fill="${bg}"/>` : "") +
  `<path d="${OUTER}" fill="url(#g)"/><path d="${INNER}" fill="${ink}"/>` +
  `<g fill="url(#m)" transform="${GAVEL_T}">${GAVEL_HEAD}${GAVEL_HANDLE}</g>` +
  `<path d="${BLOCK}" fill="url(#g)"/>` +
  `<path d="${STRIKE}" stroke="#3ee6c8" stroke-width="2" stroke-linecap="round"/></svg>`;

/**
 * AuctionX mark: the portfolio site's hexagon with a gavel striking its block
 * inside. `filled={false}` draws an outline version (back-to-top button).
 */
export function HexMark({ className = "size-8", filled = true, title }: { className?: string; filled?: boolean; title?: string }) {
  const gid = filled ? "hex-g" : "hex-g-line";
  return (
    <svg viewBox="0 0 64 64" className={className} role={title ? "img" : undefined} aria-hidden={title ? undefined : true} aria-label={title}>
      <defs>
        <linearGradient id={gid} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#b04dff" />
          <stop offset=".55" stopColor="#6d6ff2" />
          <stop offset="1" stopColor="#3ee6c8" />
        </linearGradient>
      </defs>
      {filled ? (
        <>
          <path d={OUTER} fill={`url(#${gid})`} />
          <path d={INNER} style={{ fill: "var(--bg, #07070d)" }} />
          <g transform={GAVEL_T} style={{ fill: "var(--text, #fff)" }} dangerouslySetInnerHTML={{ __html: GAVEL_HEAD + GAVEL_HANDLE }} />
          <path d={BLOCK} fill={`url(#${gid})`} />
          <path d={STRIKE} stroke="#3ee6c8" strokeWidth="2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <path d={OUTER} fill="none" stroke={`url(#${gid})`} strokeWidth="2.5" />
          <g transform={GAVEL_T} fill={`url(#${gid})`} dangerouslySetInnerHTML={{ __html: GAVEL_HEAD + GAVEL_HANDLE }} />
          <path d={BLOCK} fill={`url(#${gid})`} />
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
