import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";
import { Spinner } from "./spinner";

type Variant = "primary" | "royal" | "glass" | "secondary" | "ghost" | "danger" | "sold" | "quiet";
type Size = "sm" | "md" | "lg" | "xl";

const base =
  "group relative inline-flex items-center justify-center gap-2 font-semibold tracking-[-0.005em] select-none whitespace-nowrap border transition-[transform,box-shadow,border-color,background-color,color,opacity,filter] duration-150 ease-out motion-safe:active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-50 disabled:active:scale-100 aria-disabled:cursor-not-allowed aria-disabled:opacity-50";

/**
 * Modern buttons: softly rounded rectangles with a crisp 1px edge, a fine top
 * highlight and a tight shadow, the way premium product sites draw them.
 * Gold-to-orange for the main action, royal blue with a gold edge for the
 * second, dark glass for everything else.
 */
const variants: Record<Variant, string> = {
  primary:
    "border-[#c9740f] bg-[linear-gradient(180deg,#ffcf6a_0%,#f7a72a_55%,#ec8a18_100%)] text-[#1f1000] shadow-[inset_0_1px_0_rgb(255_255_255/0.55),0_1px_2px_rgb(0_0_0/0.4),0_8px_20px_-10px_rgb(236_138_24/0.65)] hover:brightness-[1.05] hover:shadow-[inset_0_1px_0_rgb(255_255_255/0.6),0_1px_2px_rgb(0_0_0/0.4),0_12px_26px_-10px_rgb(236_138_24/0.8)] btn-shine",
  royal:
    "border-[#1d3a9e] bg-[linear-gradient(180deg,#4d78f2_0%,#2f5be0_55%,#2449c4_100%)] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.28),inset_0_0_0_1px_rgb(245_180_80/0.18),0_1px_2px_rgb(0_0_0/0.4),0_8px_20px_-10px_rgb(47_91_224/0.7)] hover:brightness-110 btn-shine",
  glass:
    "border-[color-mix(in_srgb,var(--text)_14%,transparent)] bg-[color-mix(in_srgb,var(--text)_5%,transparent)] text-text shadow-[inset_0_1px_0_var(--edge-light),0_1px_2px_rgb(0_0_0/0.25)] hover:border-[color-mix(in_srgb,var(--text)_24%,transparent)] hover:bg-[color-mix(in_srgb,var(--text)_9%,transparent)]",
  secondary:
    "border-[color-mix(in_srgb,var(--text)_16%,transparent)] bg-[color-mix(in_srgb,var(--text)_3%,transparent)] text-text shadow-[inset_0_1px_0_var(--edge-light),0_1px_2px_rgb(0_0_0/0.25)] hover:border-[color-mix(in_srgb,var(--accent-edge)_70%,transparent)] hover:bg-[color-mix(in_srgb,var(--accent)_8%,transparent)] hover:text-accent-text",
  ghost: "border-transparent bg-transparent text-muted hover:bg-[color-mix(in_srgb,var(--text)_7%,transparent)] hover:text-text",
  quiet: "border-transparent bg-transparent font-semibold text-muted underline-offset-4 hover:text-text hover:underline",
  danger:
    "border-[color-mix(in_srgb,var(--danger)_55%,transparent)] bg-[color-mix(in_srgb,var(--danger)_8%,transparent)] text-danger hover:border-danger hover:bg-[color-mix(in_srgb,var(--danger)_14%,transparent)]",
  sold: "border-[#0f6a32] bg-[linear-gradient(180deg,#2bb866_0%,#18934a_55%,#117a3c_100%)] text-white shadow-[inset_0_1px_0_rgb(255_255_255/0.3),0_1px_2px_rgb(0_0_0/0.4),0_8px_20px_-10px_rgb(24_147_74/0.7)] hover:brightness-110 btn-shine",
};

const sizes: Record<Size, string> = {
  sm: "h-8 rounded-[8px] px-3 text-[0.8125rem]",
  md: "h-10 rounded-[10px] px-4 text-sm",
  lg: "h-11 rounded-[11px] px-5 text-[0.9375rem]",
  xl: "h-12 rounded-[12px] px-6 text-[0.9375rem] sm:px-7",
};

export function buttonClass(variant: Variant = "secondary", size: Size = "md", extra = "") {
  const gleam = variant === "primary" && size === "xl" ? " btn-gleam" : "";
  return `${base} ${variants[variant]} ${sizes[size]}${gleam} ${extra}`.trim();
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
      <span>{loading && loadingLabel ? loadingLabel : children}</span>
    </button>
  );
}

type ButtonLinkProps = ComponentProps<typeof Link> & { variant?: Variant; size?: Size; icon?: ReactNode };

export function ButtonLink({ variant = "secondary", size = "md", icon, className = "", children, ...rest }: ButtonLinkProps) {
  return (
    <Link className={buttonClass(variant, size, className)} {...rest}>
      {icon ? <span className={ICON}>{icon}</span> : null}
      <span>{children}</span>
    </Link>
  );
}
