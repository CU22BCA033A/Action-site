import { useId } from "react";
import type { RoleIconKey } from "@/lib/sports/config";

/**
 * Role icons drawn for this site (no stock art): a willow bat for batters, a
 * seamed red ball with motion lines for bowlers, bat and ball crossed for
 * all-rounders, and a keeper's glove for wicketkeepers. One shared style:
 * soft gradient fills, a darker outline and a small highlight, so they read
 * at 16px and still look polished at 48px. Which icon a role uses is data
 * (`icon` on the role in the sport's config). Decorative: the role's text
 * label is always shown next to it.
 */
export function RoleIcon({ icon, className = "size-4" }: { icon: RoleIconKey; className?: string }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg aria-hidden="true" focusable="false" viewBox="0 0 24 24" className={`shrink-0 ${className}`}>
      <defs>
        <linearGradient id={`${id}w`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#ffe3a3" />
          <stop offset=".55" stopColor="#f0b95a" />
          <stop offset="1" stopColor="#c98a2b" />
        </linearGradient>
        <radialGradient id={`${id}r`} cx=".35" cy=".3" r=".8">
          <stop offset="0" stopColor="#ff7a6b" />
          <stop offset=".55" stopColor="#dc2626" />
          <stop offset="1" stopColor="#7f1d1d" />
        </radialGradient>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8f9bff" />
          <stop offset="1" stopColor="#4b3fc4" />
        </linearGradient>
      </defs>
      {icon === "bat" && <Bat id={id} />}
      {icon === "ball" && (
        <>
          <path d="M1.5 9.5h5M1 13h4.2M2 16.5h4.5" stroke="#f59e0b" strokeWidth="1.4" strokeLinecap="round" opacity=".9" />
          <Ball id={id} cx={14.5} cy={13} r={7.5} />
        </>
      )}
      {icon === "all_rounder" && (
        <>
          <Bat id={id} />
          <Ball id={id} cx={17.4} cy={17.6} r={4.6} />
        </>
      )}
      {icon === "gloves" && <Glove id={id} />}
    </svg>
  );
}

/** Willow blade, splice and wrapped grip, leaning 40 degrees. */
function Bat({ id }: { id: string }) {
  return (
    <g transform="rotate(40 12 12) translate(12 12) scale(1.12) translate(-12 -12.4)">
      <rect x="10.85" y="0.6" width="2.3" height="7.4" rx="1.1" fill="#312e81" />
      <path d="M10.85 2.4h2.3M10.85 4.2h2.3M10.85 6h2.3" stroke="#6d6ff2" strokeWidth=".7" />
      <path d="M9.2 7.6h5.6l.6 1.4v12.4a2 2 0 0 1-2 2h-2.8a2 2 0 0 1-2-2V9z" fill={`url(#${id}w)`} stroke="#8a5a14" strokeWidth=".7" strokeLinejoin="round" />
      <path d="M12 9.6v11.6" stroke="#fff4d6" strokeWidth=".9" strokeLinecap="round" opacity=".75" />
      <path d="M10.2 18.6h3.6" stroke="#8a5a14" strokeWidth=".6" opacity=".6" />
    </g>
  );
}

/** Red leather ball with a stitched seam and a soft highlight. */
function Ball({ id, cx, cy, r }: { id: string; cx: number; cy: number; r: number }) {
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill={`url(#${id}r)`} stroke="#5f1111" strokeWidth=".7" />
      <path d={`M${cx - r * 0.62} ${cy - r * 0.78}Q${cx + r * 0.05} ${cy} ${cx - r * 0.62} ${cy + r * 0.78}`} fill="none" stroke="#fde68a" strokeWidth=".7" />
      <path d={`M${cx - r * 0.38} ${cy - r * 0.92}Q${cx + r * 0.32} ${cy} ${cx - r * 0.38} ${cy + r * 0.92}`} fill="none" stroke="#fde68a" strokeWidth=".7" strokeDasharray=".9 .7" />
      <ellipse cx={cx + r * 0.38} cy={cy - r * 0.4} rx={r * 0.22} ry={r * 0.14} fill="#fff" opacity=".45" transform={`rotate(-35 ${cx + r * 0.38} ${cy - r * 0.4})`} />
    </g>
  );
}

/** A keeper's glove, palm out, with finger seams, webbing and a cuff. */
function Glove({ id }: { id: string }) {
  return (
    <g>
      <path
        d="M6 12.6V6.2a1.6 1.6 0 0 1 3.2 0V4.6a1.6 1.6 0 0 1 3.2 0v.2a1.6 1.6 0 0 1 3.2 0V6a1.6 1.6 0 0 1 3.2 0v8.4c0 3.4-2.4 5.8-5.8 5.8h-1.4c-2 0-3.3-.9-4.3-2.4L3.7 13.6a1.5 1.5 0 0 1 2.3-1.9z"
        fill={`url(#${id}g)`}
        stroke="#262163"
        strokeWidth=".8"
        strokeLinejoin="round"
      />
      <path d="M9.2 6.2v5.4M12.4 4.8v6.8M15.6 6v5.6" stroke="#c7ccff" strokeWidth=".7" strokeLinecap="round" opacity=".8" />
      <path d="M6 12.6c1.4.6 2.4 1.6 3 3" fill="none" stroke="#3ee6c8" strokeWidth="1.1" strokeLinecap="round" />
      <rect x="8.4" y="19.6" width="8.4" height="3.2" rx="1" fill="#3ee6c8" stroke="#0a6b5c" strokeWidth=".6" />
    </g>
  );
}
