"use client";

import { Search } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useId, useMemo, useRef, useState } from "react";
import { useT } from "@/components/i18n/i18n-provider";
import { toggleTheme } from "@/components/layout/theme-toggle";

type Item = { label: string; hint: string; href: string };

/**
 * Ctrl+K / Cmd+K quick navigation (portfolio site CommandPalette). A real
 * modal dialog: focus moves in, Escape closes, focus returns to where it was.
 * Typing anything also offers a site search for those words.
 */
export function CommandPalette() {
  const t = useT();
  const router = useRouter();
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const listId = useId();
  const [q, setQ] = useState("");
  const [idx, setIdx] = useState(0);

  const all: Item[] = useMemo(
    () => [
      { label: t("nav.home"), hint: t("fx.palettePage"), href: "/" },
      { label: t("nav.auctions"), hint: t("fx.palettePage"), href: "/auctions" },
      { label: t("nav.howItWorks"), hint: t("fx.palettePage"), href: "/how-it-works" },
      { label: t("nav.faq"), hint: t("fx.palettePage"), href: "/faq" },
      { label: t("nav.contact"), hint: t("fx.palettePage"), href: "/contact" },
      { label: t("nav.join"), hint: t("fx.palettePage"), href: "/join" },
      { label: t("nav.search"), hint: t("fx.palettePage"), href: "/search" },
      { label: t("nav.admin"), hint: t("fx.palettePage"), href: "/admin/login" },
      { label: t("fx.paletteTheme"), hint: t("fx.paletteAction"), href: "theme:" },
    ],
    [t],
  );
  const needle = q.trim().toLowerCase();
  const list = all.filter((i) => i.label.toLowerCase().includes(needle)).slice(0, 8);
  if (needle.length >= 2) list.push({ label: `${t("nav.search")}: ${q.trim()}`, hint: t("fx.paletteAction"), href: `/search?q=${encodeURIComponent(q.trim())}` });
  const active = Math.min(idx, Math.max(0, list.length - 1));

  const open = () => {
    const d = dialog.current;
    if (!d || d.open) return;
    setQ("");
    setIdx(0);
    d.showModal();
    input.current?.focus();
  };
  const close = () => dialog.current?.close();

  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (dialog.current?.open) dialog.current.close();
        else open();
      }
    };
    const ev = () => open();
    window.addEventListener("keydown", key);
    window.addEventListener("open-palette", ev);
    return () => {
      window.removeEventListener("keydown", key);
      window.removeEventListener("open-palette", ev);
    };
  }, []);

  const go = (it: Item) => {
    close();
    if (it.href === "theme:") toggleTheme();
    else router.push(it.href);
  };

  return (
    <dialog
      ref={dialog}
      aria-label={t("fx.paletteTitle")}
      className="m-0 mx-auto mt-[15vh] w-[calc(100%-2rem)] max-w-xl overflow-hidden rounded-xl border border-line bg-surface p-0 text-text backdrop:bg-[var(--overlay)]"
      onClick={(e) => {
        if (e.target === dialog.current) close();
      }}
    >
      <div className="flex items-center gap-3 border-b border-line px-4">
        <Search className="size-4 shrink-0 text-faint" aria-hidden="true" />
        <input
          ref={input}
          value={q}
          role="combobox"
          aria-expanded="true"
          aria-controls={listId}
          aria-activedescendant={list.length ? `${listId}-${active}` : undefined}
          aria-label={t("fx.paletteTitle")}
          onChange={(e) => {
            setQ(e.target.value);
            setIdx(0);
          }}
          onKeyDown={(e) => {
            if (e.key === "ArrowDown") {
              e.preventDefault();
              setIdx(Math.min(active + 1, list.length - 1));
            }
            if (e.key === "ArrowUp") {
              e.preventDefault();
              setIdx(Math.max(active - 1, 0));
            }
            if (e.key === "Enter" && list[active]) {
              e.preventDefault();
              go(list[active]);
            }
          }}
          placeholder={t("fx.palettePlaceholder")}
          className="h-14 w-full bg-transparent text-sm outline-none placeholder:text-faint"
        />
      </div>
      <ul id={listId} role="listbox" aria-label={t("fx.paletteTitle")} className="max-h-[50vh] overflow-auto p-2">
        {list.map((it, i) => (
          <li
            key={it.href + it.label}
            id={`${listId}-${i}`}
            role="option"
            aria-selected={i === active}
            onMouseEnter={() => setIdx(i)}
            onClick={() => go(it)}
            className={`flex cursor-pointer items-center justify-between gap-3 rounded-md px-3 py-2.5 text-sm ${i === active ? "bg-[rgb(var(--accent-rgb)/0.18)] text-text" : "text-muted"}`}
          >
            <span className="min-w-0 truncate">{it.label}</span>
            <span className="btn-face shrink-0 text-[0.55rem] text-faint">{it.hint}</span>
          </li>
        ))}
        {!list.length ? <li className="px-3 py-6 text-center text-sm text-faint">{t("fx.paletteNoResults")}</li> : null}
      </ul>
      <div className="flex flex-wrap gap-x-4 gap-y-1 border-t border-line px-4 py-2 text-xs text-faint">
        <span>{t("fx.paletteNavigate")}</span>
        <span>{t("fx.paletteEnter")}</span>
        <span>{t("fx.paletteEsc")}</span>
      </div>
    </dialog>
  );
}
