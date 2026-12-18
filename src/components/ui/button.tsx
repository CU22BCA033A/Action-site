import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { ScrambleText } from "@/components/fx/scramble-text";
import { Spinner } from "./spinner";

type Variant = "primary" | "royal" | "glass" | "secondary" | "ghost" | "danger" | "sold" | "quiet";
type Size = "sm" | "md" | "lg" | "xl";

const base =
  "group inline-flex max-w-full items-center justify-center gap-2 select-none text-center leading-snug border transition-[transform,border-color,background-color,color,opacity] duration-300 ease-out motion-safe:active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 aria-disabled:cursor-not-allowed aria-disabled:opacity-55";

/**
 * Buttons from the owner's portfolio site (CU22BCA033A/my-site):
 * primary is the "btn-glow" (a faint glass fill with a light travelling round
 * the edge), secondary is the thin outlined button. Royal is the glow button
 * with an indigo tint, sold stays green because green means sold in the room.
 */
const variants: Record<Variant, string> = {
  primary: "btn-glow btn-face border-transparent bg-[rgb(var(--fg-rgb)/0.05)] text-text hover:bg-[rgb(var(--fg-rgb)/0.1)]",
  royal: "btn-glow btn-face border-transparent bg-[rgb(var(--accent-rgb)/0.16)] text-text hover:bg-[rgb(var(--accent-rgb)/0.26)]",
  secondary: "btn-face border-line text-muted hover:border-[rgb(var(--fg-rgb)/0.3)] hover:text-text",
  glass: "btn-face border-line bg-[rgb(var(--fg-rgb)/0.03)] text-text hover:border-[rgb(var(--fg-rgb)/0.3)] hover:bg-[rgb(var(--fg-rgb)/0.07)]",
  ghost: "font-semibold bg-transparent text-text border-transparent hover:border-line-strong active:bg-surface-2",
  quiet: "bg-transparent font-semibold text-muted border-transparent underline-offset-4 hover:text-text hover:underline",
  danger: "btn-face bg-transparent text-danger border-[color-mix(in_srgb,var(--danger)_60%,transparent)] hover:border-danger active:bg-danger-surface",
  sold: "btn-face border-transparent bg-[linear-gradient(180deg,#22a35a,#15803d_55%,#0f6a32)] text-sold-ink hover:brightness-110",
};

const sizes: Record<Size, string> = {
  sm: "min-h-9 rounded-md px-3 py-1.5 text-[0.6rem]",
  md: "min-h-11 rounded-md px-5 py-2 text-[0.62rem]",
  lg: "min-h-12 rounded-md px-6 py-2 text-[0.66rem]",
  xl: "min-h-[3.25rem] rounded-md px-7 py-2 text-[0.7rem] sm:px-8",
};

export function buttonClass(variant: Variant = "secondary", size: Size = "md", extra = "") {
  return `${base} ${variants[variant]} ${sizes[size]} ${extra}`.trim();
}

/** Icons tip slightly on hover, like a gavel about to strike. */
const ICON = "inline-flex shrink-0 transition-transform duration-300 ease-out motion-safe:group-hover:-rotate-12 motion-safe:group-hover:scale-110";

type ButtonProps = ComponentProps<"button"> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  loadingLabel?: string;
  icon?: ReactNode;
};

export function Button({ variant = "secondary", size = "md", loading, loadingLabel, icon, className = "", children, disabled, type = "button", ...rest }: ButtonProps) {
  return (
    <button type={type} className={buttonClass(variant, size, className)} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading ? <Spinner /> : icon ? <span className={ICON}>{icon}</span> : null}
      <Label variant={variant}>{loading && loadingLabel ? loadingLabel : children}</Label>
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & { variant?: Variant; size?: Size; icon?: ReactNode };

export function ButtonLink({ variant = "secondary", size = "md", icon, className = "", children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {icon ? <span className={ICON}>{icon}</span> : null}
      <Label variant={variant}>{children}</Label>
    </Link>
  );
}

/** Plain-text labels on the lettered buttons scramble on hover, as on the portfolio site. */
function Label({ variant, children }: { variant: Variant; children: ReactNode }) {
  if (typeof children === "string" && variant !== "ghost" && variant !== "quiet") return <ScrambleText text={children} trigger="hover" />;
  return <span>{children}</span>;
}
