/**
 * AuctionX brand: the owner's own logo (src/assets/brand/auctionx-logo-source.webp),
 * a lightning-lit X with a gavel. `scripts/generate-icons.ts` cuts every size
 * from it: the emblem (X and gavel only) used here and for the favicons, and
 * the full logo with the words, used by the intro.
 * The wordmark beside the emblem is set in the wide display face.
 */

/** The X-and-gavel emblem. Decorative unless `title` is given. */
export function LogoMark({ className = "size-8", title, large = false }: { className?: string; title?: string; large?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- a fixed tiny brand asset; next/image adds nothing here.
    <img
      src={large ? "/brand/auctionx-emblem-lg.webp" : "/brand/auctionx-emblem.webp"}
      width={large ? 448 : 96}
      height={large ? 448 : 96}
      alt={title ?? ""}
      aria-hidden={title ? undefined : true}
      decoding="async"
      draggable={false}
      className={`shrink-0 rounded-[22%] object-contain ${className}`}
    />
  );
}

/** The full logo with "AUCTIONX / ACTION & BIDS" (765:740). */
export function FullLogo({ className = "w-64", priority = false }: { className?: string; priority?: boolean }) {
  return (
    // eslint-disable-next-line @next/next/no-img-element -- shown by the intro before hydration; must not wait for the image optimiser.
    <img
      src="/brand/auctionx-logo.webp"
      width={640}
      height={619}
      alt=""
      aria-hidden="true"
      decoding="async"
      fetchPriority={priority ? "high" : undefined}
      draggable={false}
      className={`h-auto object-contain ${className}`}
    />
  );
}

/** Wide, letter-spaced brand name, as in the portfolio site's logo. */
export function Wordmark({ brand, className = "" }: { brand: string; className?: string }) {
  return <span className={`wordmark inline-block leading-none ${className}`}>{brand}</span>;
}
