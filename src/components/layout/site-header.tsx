"use client";

import { Command, Menu, Search, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogoMark, Wordmark } from "@/components/brand/logo";
import { ScrambleText } from "@/components/fx/scramble-text";
import { useT } from "@/components/i18n/i18n-provider";
import { buttonClass } from "@/components/ui/button";
import { LanguageSwitcher } from "./language-switcher";
import { ThemeToggle } from "./theme-toggle";

type NavKey = "auctions" | "howItWorks" | "sports" | "faq" | "contact";
const navItems: { href: string; key: NavKey }[] = [
  { href: "/auctions", key: "auctions" },
  { href: "/how-it-works", key: "howItWorks" },
  { href: "/faq", key: "faq" },
  { href: "/contact", key: "contact" },
];

export function SiteHeader({ brand }: { brand: string }) {
  const t = useT();
  const pathname = usePathname();
  // The menu belongs to the page it was opened on, so it closes on navigation.
  const [openedOn, setOpenedOn] = useState<string | null>(null);
  const open = openedOn === pathname;
  const setOpen = (v: boolean) => setOpenedOn(v ? pathname : null);
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const d = dialogRef.current;
    if (!d) return;
    if (open && !d.open) d.showModal();
    if (!open && d.open) {
      d.close();
      triggerRef.current?.focus();
    }
  }, [open]);

  const isActive = (href: string) => pathname === href || pathname.startsWith(`${href}/`);

  // Transparent over the hero, solid once the page scrolls (portfolio site Nav).
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    let ticking = false;
    const update = () => {
      ticking = false;
      setScrolled(window.scrollY > 30);
    };
    const on = () => {
      if (!ticking) {
        ticking = true;
        requestAnimationFrame(update);
      }
    };
    on();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);

  return (
    <header className={`sticky top-0 z-40 border-b transition-[background-color,border-color] duration-500 ${scrolled ? "border-line bg-[color-mix(in_srgb,var(--bg)_92%,transparent)]" : "border-transparent bg-transparent"}`}>
      <div className="mx-auto flex h-[4.25rem] max-w-7xl items-center gap-2 px-4 sm:px-6">
        <Link href="/" className="-ml-1 flex min-w-0 items-center gap-2.5 rounded-[var(--radius-sm)] px-1 py-1" aria-label={brand ? `${brand}, ${t("nav.home")}` : t("nav.home")}>
          <LogoMark className="size-9 shrink-0" />
          {brand ? <Wordmark brand={brand} className="truncate text-[0.8rem] sm:text-sm" /> : null}
        </Link>

        <nav aria-label={t("nav.primary")} className="ml-6 hidden xl:block">
          <ul className="flex items-center gap-1">
            {navItems.map((item) => (
              <li key={item.href}>
                <Link
                  href={item.href}
                  aria-current={isActive(item.href) ? "page" : undefined}
                  className="btn-face group relative inline-flex h-11 items-center whitespace-nowrap px-3 text-[0.62rem] text-[rgb(var(--fg-rgb)/0.7)] hover:text-text aria-[current=page]:text-text"
                >
                  <ScrambleText text={t(`nav.${item.key}`)} trigger="hover" speed={20} />
                  <span className={`absolute bottom-1.5 left-3 h-px bg-gradient-to-r from-accent to-teal transition-all duration-500 ${isActive(item.href) ? "w-[calc(100%-1.5rem)]" : "w-0 group-hover:w-[calc(100%-1.5rem)]"}`} aria-hidden="true" />
                </Link>
              </li>
            ))}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => window.dispatchEvent(new Event("open-palette"))}
            className="hidden h-8 items-center gap-1.5 rounded-md border border-line px-2 text-[0.65rem] text-faint hover:text-text xl:inline-flex"
            aria-label={t("fx.paletteOpen")}
            aria-keyshortcuts="Control+K Meta+K"
          >
            <Command className="size-3" aria-hidden="true" />
            <kbd className="font-sans">K</kbd>
          </button>
          <Link
            href="/search"
            aria-label={t("nav.search")}
            className="inline-flex size-11 items-center justify-center rounded-md border border-transparent text-muted hover:border-line hover:text-text"
          >
            <Search className="size-5" aria-hidden="true" />
          </Link>
          <div className="hidden sm:block">
            <LanguageSwitcher compact />
          </div>
          <ThemeToggle />
          <div className="ml-1 hidden md:block">
            <Link href="/join" className={buttonClass("primary", "md")}>
              {t("nav.join")}
            </Link>
          </div>
          <button
            ref={triggerRef}
            type="button"
            className="inline-flex size-11 items-center justify-center rounded-md border border-line xl:hidden"
            aria-label={t("common.openMenu")}
            aria-haspopup="dialog"
            aria-expanded={open}
            onClick={() => setOpen(true)}
          >
            <Menu className="size-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <dialog
        ref={dialogRef}
        aria-label={t("common.menu")}
        onCancel={(e) => {
          e.preventDefault();
          setOpen(false);
        }}
        className="m-0 ml-auto h-dvh max-h-dvh w-full max-w-sm border-l border-line-strong bg-surface p-0 text-text backdrop:bg-[var(--overlay)]"
        onClick={(e) => {
          if (e.target === dialogRef.current) setOpen(false);
        }}
      >
        <div className="flex h-full flex-col">
          <div className="flex h-16 items-center justify-between border-b border-line px-4">
            <span className="display text-sm uppercase tracking-[0.2em]">{t("common.menu")}</span>
            <button
              type="button"
              className="inline-flex size-11 items-center justify-center rounded-[var(--radius-sm)] border border-line-strong"
              aria-label={t("common.closeMenu")}
              onClick={() => setOpen(false)}
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>
          <nav aria-label={t("nav.primary")} className="flex-1 overflow-y-auto px-2 py-3">
            <ul className="flex flex-col">
              {[{ href: "/", key: "home" as const }, ...navItems, { href: "/search", key: "search" as const }].map((item) => (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    aria-current={pathname === item.href ? "page" : undefined}
                    className="flex min-h-12 items-center border-b border-line px-4 font-display text-sm uppercase tracking-[0.15em] hover:text-accent-text aria-[current=page]:text-accent-text"
                  >
                    {t(`nav.${item.key}`)}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <div className="flex flex-col gap-3 border-t border-line p-4">
            <Link href="/join" className={buttonClass("primary", "lg", "w-full")}>
              {t("nav.join")}
            </Link>
            <LanguageSwitcher />
          </div>
        </div>
      </dialog>
    </header>
  );
}
