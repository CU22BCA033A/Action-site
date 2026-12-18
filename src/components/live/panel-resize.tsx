"use client";

import { useEffect, useRef, useState, useSyncExternalStore, type CSSProperties, type KeyboardEvent, type PointerEvent } from "react";

/**
 * Adjustable side-panel widths for the auction room. Each viewer drags the
 * edge of the teams or activity panel (or focuses it and uses the arrow
 * keys) to the width they want. Every visit opens at the default layout;
 * an adjusted width lasts for that browser tab (sessionStorage) only.
 */

export type PanelSide = "teams" | "activity";
type Widths = Partial<Record<PanelSide, number>>;

const KEY = "room-panel-widths";
const EVENT = "room-panel-widths";
export const PANEL_MIN = 272;
export const PANEL_MAX = 640;
const STEP = 16;
/** Default width before the first measurement (19.5rem). The CSS default is clamp(19.5rem, 20.75vw, 26rem). */
const DEFAULT_PX = 312;
let memory = "";

function read(): string {
  try {
    return window.sessionStorage.getItem(KEY) ?? memory;
  } catch {
    return memory;
  }
}
function subscribe(cb: () => void) {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}
const clamp = (n: number) => Math.round(Math.min(PANEL_MAX, Math.max(PANEL_MIN, n)));

export function usePanelWidths() {
  const raw = useSyncExternalStore(subscribe, read, () => "");
  let widths: Widths = {};
  try {
    const saved = raw ? (JSON.parse(raw) as Widths) : null;
    if (saved && typeof saved === "object") {
      for (const k of ["teams", "activity"] as const) if (typeof saved[k] === "number") widths[k] = clamp(saved[k]!);
    }
  } catch {
    widths = {};
  }
  const set = (side: PanelSide, px: number | null) => {
    const next: Widths = { ...widths };
    if (px === null) delete next[side];
    else next[side] = clamp(px);
    memory = JSON.stringify(next);
    try {
      window.sessionStorage.setItem(KEY, memory);
    } catch {
      /* storage blocked: memory keeps it for this visit */
    }
    window.dispatchEvent(new Event(EVENT));
  };
  /** CSS variables read by the room grids (`--teams-w`, `--activity-w`). Unset means the default width. */
  const style: CSSProperties = {
    ...(widths.teams ? { ["--teams-w" as string]: `${widths.teams}px` } : {}),
    ...(widths.activity ? { ["--activity-w" as string]: `${widths.activity}px` } : {}),
  };
  return { widths, set, style };
}

/**
 * The draggable edge of a side panel. Place it inside the panel's wrapper
 * (which must be `relative`). Arrow keys change the width by 16px (64px with
 * Shift), Home and End jump to the narrowest and widest, Enter or a double
 * click puts the default width back.
 */
export function PanelResizeHandle({ side, label, value, onChange, className = "" }: { side: PanelSide; label: string; value: number | undefined; onChange: (px: number | null) => void; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const drag = useRef<{ x: number; w: number } | null>(null);
  // The teams panel sits on the left, so dragging right widens it; the activity panel is the opposite.
  const dir = side === "teams" ? 1 : -1;
  const current = () => value ?? ref.current?.parentElement?.getBoundingClientRect().width ?? DEFAULT_PX;
  // The real width of the panel, so assistive tech hears the right value before any resize.
  const [measured, setMeasured] = useState(DEFAULT_PX);
  useEffect(() => {
    const panel = ref.current?.parentElement;
    if (!panel || typeof ResizeObserver === "undefined") return;
    const ro = new ResizeObserver(() => setMeasured(panel.getBoundingClientRect().width));
    ro.observe(panel);
    return () => ro.disconnect();
  }, []);

  const onPointerDown = (e: PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    e.preventDefault();
    drag.current = { x: e.clientX, w: current() };
    e.currentTarget.setPointerCapture(e.pointerId);
  };
  const onPointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!drag.current) return;
    onChange(drag.current.w + dir * (e.clientX - drag.current.x));
  };
  const end = () => {
    drag.current = null;
  };
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const step = e.shiftKey ? STEP * 4 : STEP;
    if (e.key === "ArrowLeft" || e.key === "ArrowRight") {
      e.preventDefault();
      onChange(current() + (e.key === "ArrowRight" ? step : -step) * dir);
    } else if (e.key === "Home") {
      e.preventDefault();
      onChange(PANEL_MIN);
    } else if (e.key === "End") {
      e.preventDefault();
      onChange(PANEL_MAX);
    } else if (e.key === "Enter") {
      e.preventDefault();
      onChange(null);
    }
  };

  return (
    <div
      ref={ref}
      role="separator"
      aria-orientation="vertical"
      aria-label={label}
      aria-valuemin={PANEL_MIN}
      aria-valuemax={PANEL_MAX}
      aria-valuenow={Math.round(value ?? measured)}
      tabIndex={0}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={end}
      onPointerCancel={end}
      onKeyDown={onKeyDown}
      onDoubleClick={() => onChange(null)}
      title={label}
      className={`group absolute inset-y-0 z-20 hidden w-3 cursor-col-resize touch-none select-none outline-none ${side === "teams" ? "-right-1.5" : "-left-1.5"} ${className}`}
    >
      <span aria-hidden="true" className="absolute inset-y-0 left-1/2 w-px -translate-x-1/2 bg-transparent transition-colors group-hover:bg-accent group-focus-visible:w-[3px] group-focus-visible:bg-focus group-active:bg-accent" />
      <span aria-hidden="true" className="absolute left-1/2 top-1/2 h-10 w-1.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-line-strong opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100" />
    </div>
  );
}
