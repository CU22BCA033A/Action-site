"use client";

import { DownloadLink } from "@/components/ui/download-link";
import { VisitorCount } from "@/components/layout/visitor-count";
import { PlayerListButton } from "./player-list-dialog";
import { BarChart3, ChevronDown, Download, Eye, History, Home, ListOrdered, PanelLeft, PanelRight, Projector, Radio, UserRound, Users, X } from "lucide-react";
import Link from "next/link";
import { useState, useSyncExternalStore } from "react";
import { useI18n } from "@/components/i18n/i18n-provider";
import { LogoMark } from "@/components/brand/logo";
import { PlayerPhoto, TeamMark } from "@/components/auction/identity";
import { RoleIcon } from "@/components/auction/role-icon";
import type { ComponentProps } from "react";
import { formatPoints } from "@/lib/format";
import type { PublicTeam, Snapshot } from "@/lib/live/types";
import { ConnectionBanner, Price, roleInfo, teamById } from "./bits";
import { useLive } from "./live-provider";
import { PanelResizeHandle, usePanelWidths } from "./panel-resize";
import { RoomStage } from "./room-stage";
import { playSold, readSound, useSaleSound } from "./sale-sound";
import { SoldMoment, useSoldMoment } from "./sold-moment";
import { useCountdown, useLotClock } from "./use-live-auction";
import { siteConfig } from "@config";

/**
 * The live auction room, laid out like the owner's reference: a slim top
 * bar, then three full-height columns (teams, the player, live activity)
 * under one header row. Each column scrolls on its own. Phones stack them:
 * player, teams, activity.
 */
type Panels = { teams: boolean; activity: boolean };
const PANELS_KEY = "room-panels";

const PANELS_EVENT = "room-panels-change";
/** Fallback when the browser blocks storage (private mode): kept for this visit. */
let panelsMemory = "";

function readPanels(): string {
  try {
    return window.localStorage.getItem(PANELS_KEY) ?? panelsMemory;
  } catch {
    return panelsMemory;
  }
}
function subscribePanels(cb: () => void) {
  window.addEventListener(PANELS_EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(PANELS_EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

/** Which side panels this viewer keeps open. Remembered on this device only; both open by default. */
function usePanels() {
  const raw = useSyncExternalStore(subscribePanels, readPanels, () => "");
  let panels: Panels = { teams: true, activity: true };
  try {
    const saved = raw ? (JSON.parse(raw) as Partial<Panels>) : null;
    if (saved) panels = { teams: saved.teams !== false, activity: saved.activity !== false };
  } catch {
    /* ignore a damaged value */
  }
  const toggle = (k: keyof Panels) => {
    const next = { ...panels, [k]: !panels[k] };
    panelsMemory = JSON.stringify(next);
    try {
      window.localStorage.setItem(PANELS_KEY, JSON.stringify(next));
    } catch {
      /* storage blocked: panelsMemory keeps the choice for this visit */
    }
    window.dispatchEvent(new Event(PANELS_EVENT));
  };
  return { panels, toggle };
}

export function LiveView() {
  const { snapshot, connection } = useLive();
  const { t } = useI18n();
  const { panels, toggle } = usePanels();
  const widths = usePanelWidths();
  const sold = useSoldMoment(snapshot, 2300, () => {
    if (readSound()) playSold();
  });
  return (
    <div className="room-type flex min-h-dvh flex-col bg-bg xl:h-dvh">
      <a href="#room" className="sr-only-focusable fixed left-3 top-3 z-[70] rounded-[var(--radius-sm)] border-2 border-focus bg-surface px-4 py-3 font-semibold">
        {t("common.skipToContent")}
      </a>
      {sold.active ? <SoldMoment snapshot={snapshot} onDismiss={sold.dismiss} /> : null}
      <RoomTopBar panels={panels} onToggle={toggle} />
      <ConnectionBanner state={connection} />
      <main id="room" tabIndex={-1} style={widths.style} className={`grid min-h-0 flex-1 grid-cols-[minmax(0,1fr)] outline-none ${gridFor(panels)}`}>
        <div className="order-1 flex min-h-0 min-w-0 flex-col lg:order-2">
          <FloorPanel />
        </div>
        {panels.teams ? (
          <div
            className={`relative order-2 min-h-0 min-w-0 border-t border-line lg:order-1 lg:border-r lg:border-t-0 ${panels.activity ? "lg:row-span-2 xl:row-span-1" : ""}`}
          >
            <TeamsRail snapshot={snapshot} onClose={() => toggle("teams")} />
            <PanelResizeHandle side="teams" label={t("live.resizeTeams")} value={widths.widths.teams} onChange={(px) => widths.set("teams", px)} className="lg:block" />
          </div>
        ) : null}
        {panels.activity ? (
          <div
            className={`relative order-3 min-h-0 min-w-0 border-t border-line ${panels.teams ? "lg:col-start-2 xl:col-start-auto xl:border-l xl:border-t-0" : "lg:border-l lg:border-t-0"}`}
          >
            <ActivityFeed snapshot={snapshot} onClose={() => toggle("activity")} />
            <PanelResizeHandle side="activity" label={t("live.resizeActivity")} value={widths.widths.activity} onChange={(px) => widths.set("activity", px)} className={panels.teams ? "xl:block" : "lg:block"} />
          </div>
        ) : null}
      </main>
    </div>
  );
}

/** Column widths for the open panels; the player card takes the rest. */
function gridFor(p: Panels) {
  if (p.teams && p.activity) return "lg:grid-cols-[min(var(--teams-w,clamp(19.5rem,20.75vw,26rem)),32vw)_minmax(0,1fr)] xl:grid-cols-[min(var(--teams-w,clamp(19.5rem,20.75vw,26rem)),32vw)_minmax(0,1fr)_min(var(--activity-w,clamp(19.5rem,20.75vw,26rem)),32vw)]";
  if (p.teams) return "lg:grid-cols-[min(var(--teams-w,clamp(19.5rem,20.75vw,26rem)),32vw)_minmax(0,1fr)]";
  if (p.activity) return "lg:grid-cols-[minmax(0,1fr)_min(var(--activity-w,clamp(19.5rem,20.75vw,26rem)),32vw)]";
  return "";
}

/** Close button in a panel's header. */
function PanelClose({ label, onClose }: { label: string; onClose: () => void }) {
  return (
    <button
      type="button"
      onClick={onClose}
      aria-label={label}
      title={label}
      className="ml-auto inline-flex size-9 shrink-0 items-center justify-center rounded-full text-muted transition-colors hover:bg-surface-2 hover:text-text"
    >
      <X className="size-4" aria-hidden="true" />
    </button>
  );
}

/** Two stacked squares: the usual "copy" glyph, drawn to match the bar. */
function CopyGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <rect x="8" y="8" width="12" height="12" rx="2.5" />
      <path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" />
    </svg>
  );
}

/** Slim bar: brand, auction name, spectating and status pills, copy link; section links on the right. */
function RoomTopBar({ panels, onToggle }: { panels: Panels; onToggle: (k: keyof Panels) => void }) {
  const { snapshot } = useLive();
  const { t } = useI18n();
  const a = snapshot.auction;
  const base = `/auctions/${a.slug}`;
  const [copied, setCopied] = useState(false);
  const live = a.status === "live";
  const links = [
    { href: `${base}/teams`, label: t("live.tab.teams"), icon: Users },
    { href: `${base}/players`, label: t("live.tab.players"), icon: UserRound },
    { href: `${base}/results`, label: t("live.tab.results"), icon: ListOrdered },
    { href: `${base}/stats`, label: t("live.tab.stats"), icon: BarChart3 },
  ];
  const iconBtn = "inline-flex size-10 shrink-0 items-center justify-center rounded-[0.7rem] border border-line bg-surface text-muted hover:border-line-strong hover:text-text";
  return (
    <header className="flex min-h-16 shrink-0 flex-wrap items-center gap-x-3 gap-y-2 border-b border-line bg-bg px-4 py-2.5 sm:px-5">
      <Link href="/" aria-label={t("nav.home")} className="shrink-0">
        <LogoMark className="size-8" />
      </Link>
      <h1 className="min-w-0 truncate text-sm font-semibold sm:text-base">{a.name}</h1>
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-[color-mix(in_srgb,var(--royal)_55%,transparent)] bg-[color-mix(in_srgb,var(--royal)_14%,transparent)] px-2.5 py-1 text-[0.68rem] font-extrabold uppercase tracking-[0.12em] text-royal-light">
        <Eye className="size-3.5" aria-hidden="true" />
        <span className="max-sm:sr-only">{t("live.spectating")}</span>
      </span>
      <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-line bg-surface px-2.5 py-1 text-[0.68rem] font-extrabold uppercase tracking-[0.12em]">
        <span aria-hidden="true" className={`size-1.5 rounded-full ${live ? "live-dot bg-remaining" : "bg-muted"}`} />
        {t(`status.${a.status}`)}
      </span>
      {a.rehearsal ? (
        <span title={t("common.rehearsalNote")} className="inline-flex shrink-0 items-center rounded-full border border-paused bg-info-surface px-2.5 py-1 text-[0.68rem] font-extrabold uppercase tracking-[0.12em]">
          {t("common.rehearsal")}
          <span className="sr-only">: {t("common.rehearsalNote")}</span>
        </span>
      ) : null}
      <VisitorCount />
      <PlayerListButton snapshot={snapshot} className="inline-flex h-10 shrink-0 items-center gap-2 rounded-[0.7rem] border border-line bg-surface px-3 text-sm font-bold text-muted hover:border-line-strong hover:text-text" />
      <span aria-hidden="true" className="hidden h-6 w-px bg-line sm:block" />
      <button
        type="button"
        className={`${iconBtn} max-sm:hidden`}
        aria-label={copied ? t("common.copied") : t("live.copyLink")}
        title={t("live.copyLink")}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(window.location.href);
            setCopied(true);
            window.setTimeout(() => setCopied(false), 2000);
          } catch {
            /* clipboard blocked */
          }
        }}
      >
        {copied ? <span className="text-xs font-bold text-remaining">OK</span> : <CopyGlyph />}
      </button>

      <div className="ml-auto flex items-center gap-1 sm:gap-1.5">
        <button
          type="button"
          className={`${iconBtn} ${panels.teams ? "!border-[color-mix(in_srgb,var(--accent-edge)_60%,transparent)] !text-accent-text" : ""}`}
          aria-pressed={panels.teams}
          aria-label={panels.teams ? t("live.hideTeamsPanel") : t("live.showTeamsPanel")}
          title={panels.teams ? t("live.hideTeamsPanel") : t("live.showTeamsPanel")}
          onClick={() => onToggle("teams")}
        >
          <PanelLeft className="size-4" aria-hidden="true" />
        </button>
        <button
          type="button"
          className={`${iconBtn} ${panels.activity ? "!border-[color-mix(in_srgb,var(--accent-edge)_60%,transparent)] !text-accent-text" : ""}`}
          aria-pressed={panels.activity}
          aria-label={panels.activity ? t("live.hideActivityPanel") : t("live.showActivityPanel")}
          title={panels.activity ? t("live.hideActivityPanel") : t("live.showActivityPanel")}
          onClick={() => onToggle("activity")}
        >
          <PanelRight className="size-4" aria-hidden="true" />
        </button>
      </div>
      <span aria-hidden="true" className="hidden h-6 w-px bg-line sm:block" />
      <nav aria-label={t("live.tabsLabel")} className="flex items-center gap-1 sm:gap-1.5">
        {links.map((l) => (
          <Link key={l.href} href={l.href} className="inline-flex h-10 min-w-10 items-center justify-center gap-2 rounded-[0.7rem] border border-transparent px-2 text-sm font-semibold text-muted hover:border-line hover:text-text sm:px-2.5">
            <l.icon className="size-4" aria-hidden="true" />
            <span className="hidden 2xl:inline">{l.label}</span>
            <span className="sr-only 2xl:hidden">{l.label}</span>
          </Link>
        ))}
        <span aria-hidden="true" className="mx-1 hidden h-6 w-px bg-line sm:block" />
        <SoundButton className={iconBtn} />
        <Link href={`${base}/screen`} className={`${iconBtn} max-sm:hidden`} aria-label={t("live.projector")} title={t("live.projector")}>
          <Projector className="size-4" aria-hidden="true" />
        </Link>
        <Link href="/" className={`${iconBtn} max-sm:hidden`} aria-label={t("nav.home")} title={t("nav.home")}>
          <Home className="size-4" aria-hidden="true" />
        </Link>
      </nav>
    </header>
  );
}

function SoundButton({ className }: { className: string }) {
  const { t } = useI18n();
  const [on, toggle] = useSaleSound();
  return (
    <button type="button" onClick={toggle} aria-pressed={on} aria-label={on ? t("screen.soundOn") : t("screen.soundOff")} title={on ? t("screen.soundOn") : t("screen.soundOff")} className={`${className} ${on ? "!border-accent !text-accent-text" : ""}`}>
      {on ? (
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4z" /><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14" /></svg>
      ) : (
        <svg viewBox="0 0 24 24" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4z" /><path d="m22 9-6 6M16 9l6 6" /></svg>
      )}
    </button>
  );
}

/** Column header shared by the three columns, so they line up in one row. */
function ColumnHeader({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  return <div className={`flex h-[4.25rem] shrink-0 items-center border-b border-line px-6 ${className}`}>{children}</div>;
}

const label = "room-label";

/** A team's own colour, or the room accent when it is missing or malformed. */
function teamColour(c: string | undefined | null) {
  return c && /^#[0-9a-f]{6}$/i.test(c) ? c : "#6d6ff2";
}

export function FloorPanel() {
  const { snapshot, serverNow } = useLive();
  const { t } = useI18n();
  const f = snapshot.floor;
  const p = snapshot.currentPlayer;
  const unit = snapshot.auction.pointsUnitLabel;
  const leader = teamById(snapshot, f.leadingTeamId);
  const buyer = teamById(snapshot, f.lastResultTeamId);
  const rtmTeam = teamById(snapshot, f.rtmTeamId);
  const left = useCountdown(f.phase === "live" ? f.timerEndsAt : null, serverNow);
  const lotSeconds = useLotClock(f.phase === "live" ? f.lotStartedAt : null, serverNow);
  // After a sale (or unsold), the floor clears and waits for the next player;
  // the SOLD moment animation plays first. The admin console still shows the
  // finished player so a sale can be undone.
  const finished = f.phase === "sold" || f.phase === "unsold";
  const contractTeam = !finished && p && snapshot.contract?.auctionPlayerId === p.auctionPlayerId ? teamById(snapshot, snapshot.contract.teamId) : undefined;
  const shownTeam = finished ? null : (contractTeam ?? leader);

  const header = (
    <ColumnHeader className="hidden gap-6 lg:flex">
      <p className="flex items-baseline gap-2">
        <span className={label}>{t("live.basePrice")}:</span>
        <span className="num text-xl font-extrabold">{p && !finished ? formatPoints(p.basePrice) : "-"}</span>
        {p && !finished ? <span className="text-sm font-semibold text-muted">{unit}</span> : null}
      </p>
      <p className="ml-auto flex min-w-0 items-center gap-2 border-l border-line pl-6">
        <span className={label}>{contractTeam ? t("contract.team") : t("live.bidder")}:</span>
        <span className={`truncate ${shownTeam ? "text-base font-extrabold" : "text-sm font-semibold text-muted"}`}>{shownTeam ? shownTeam.name : t("live.noBidsYet")}</span>
      </p>
    </ColumnHeader>
  );

  if (!p || finished) {
    const lastResult =
      p && f.phase === "sold" && buyer
        ? t("live.announceSold", { player: p.fullName, team: buyer.name, price: formatPoints(f.lastResultPrice), unit })
        : p && f.phase === "unsold"
          ? t("live.announceUnsold", { player: p.fullName })
          : null;
    return (
      <>
        {header}
        <div className="flex min-h-0 flex-1 flex-col p-4 sm:p-6 xl:p-10">
          <section aria-live="polite" className="flex min-h-96 flex-1 flex-col items-center justify-center gap-4 rounded-[2rem] border border-line bg-surface px-6 py-16 text-center">
            <span className="inline-flex size-24 items-center justify-center rounded-full bg-surface-2 text-muted">
              <Radio className="size-11" aria-hidden="true" />
            </span>
            <h2 className="text-3xl">{t("live.waitingTitle")}</h2>
            <p className="max-w-sm text-muted">{snapshot.auction.status === "completed" ? t("live.completedBody") : t("live.waitingBody")}</p>
            {lastResult ? (
              <p className="mt-2 inline-flex max-w-full items-center gap-2 rounded-full border border-line-strong bg-surface-2 px-4 py-2 text-sm">
                {f.phase === "sold" && buyer ? <TeamMark team={buyer} size={22} className="rounded-full" /> : null}
                <span className="min-w-0 truncate">{lastResult}</span>
              </p>
            ) : null}
          </section>
        </div>
      </>
    );
  }

  const announce =
    f.phase === "sold" && buyer ? t("live.announceSold", { player: p.fullName, team: buyer.name, price: formatPoints(f.lastResultPrice), unit }) :
    f.phase === "unsold" ? t("live.announceUnsold", { player: p.fullName }) :
    leader ? t("live.announceBid", { price: formatPoints(f.currentPrice), unit, team: leader.name }) : "";

  return (
    <>
      {header}
      <section aria-label={t("live.tab.live")} className="flex min-h-0 flex-1 flex-col gap-4 p-4 sm:p-6 xl:overflow-y-auto 2xl:px-10 2xl:py-8">
        <p className="sr-only" aria-live="polite" aria-atomic="true">{announce}</p>
        <RoomStage snapshot={snapshot} timerLeft={left} lotSeconds={lotSeconds} />
        {f.phase === "rtm_pending" && rtmTeam ? (
          <p className="card border-paused px-4 py-3 text-sm font-semibold">
            {t(`live.rtm.${f.rtmStage ?? "offered"}`, { label: snapshot.auction.rtmLabel, team: rtmTeam.name, leader: leader?.name ?? "" })}
          </p>
        ) : null}
        {siteConfig.builtByName ? (
          <p className="mt-auto pt-2 text-center text-[0.6875rem] font-semibold tracking-[0.04em] text-faint">{t("footer.builtBy", { name: siteConfig.builtByName })}</p>
        ) : null}
      </section>
    </>
  );
}

/** "5s ago" style label relative to the server clock of the snapshot. */
function useAgo(snapshot: Snapshot) {
  const { t } = useI18n();
  const now = Date.parse(snapshot.serverTime);
  return (iso: string | null) => {
    if (!iso) return "";
    const s = Math.max(0, Math.round((now - Date.parse(iso)) / 1000));
    if (s < 60) return t("live.secondsAgo", { n: s });
    if (s < 3600) return t("live.minutesAgo", { n: Math.floor(s / 60) });
    return t("live.hoursAgo", { n: Math.floor(s / 3600) });
  };
}

/** Live activity: a timeline of bids on the player on the floor, then a card for each recent sale. */
export function ActivityFeed({ snapshot, onClose }: { snapshot: Snapshot; onClose?: () => void }) {
  const { t } = useI18n();
  const ago = useAgo(snapshot);
  const unit = snapshot.auction.pointsUnitLabel;
  const bids = snapshot.bids.filter((b) => b.auctionPlayerId === snapshot.floor.currentAuctionPlayerId);
  return (
    <section aria-labelledby="activity-title" className="flex max-h-[48rem] min-h-0 flex-col lg:max-h-none xl:h-full">
      <ColumnHeader className="px-0">
        <h2 id="activity-title" className="flex h-full items-center gap-2.5 border-b-2 border-text px-8 text-[0.8125rem] font-extrabold uppercase !tracking-[0.12em]">
          <History className="size-4" aria-hidden="true" />
          {t("live.activity")}
        </h2>
        {onClose ? <span className="ml-auto pr-4"><PanelClose label={t("live.hideActivityPanel")} onClose={onClose} /></span> : null}
      </ColumnHeader>
      <div className="min-h-0 flex-1 overflow-y-auto scrollbar-thin">
        <h3 className={`px-8 pt-6 ${label}`}>{t("live.bidHistory")}</h3>
        {bids.length === 0 ? (
          <p className="px-8 py-3 text-sm text-muted">{t("live.noBidsYet")}</p>
        ) : (
          <ol className="relative mx-8 mt-4 border-l border-line pb-2">
            {bids.slice(0, 3).map((b, i) => {
              const team = teamById(snapshot, b.teamId);
              return (
                <li key={b.id} className="relative pb-5 pl-6">
                  <span aria-hidden="true" className="absolute -left-[5px] top-1.5 size-2.5 rounded-full border-2 border-bg" style={{ background: i === 0 ? teamColour(team?.primaryColor) : "var(--line-strong)" }} />
                  <p className={`text-[0.95rem] ${i === 0 ? "font-bold text-text" : "text-muted"}`}>
                    {t("live.bidEvent", { team: team?.name ?? "", amount: formatPoints(b.amount), unit })}
                  </p>
                  <p className={`mt-0.5 ${label}`}>{ago(b.createdAt)}</p>
                </li>
              );
            })}
          </ol>
        )}

        <h3 className={`mt-2 border-t border-line px-8 pt-6 ${label}`}>{t("live.recentSales")}</h3>
        {snapshot.recentSales.length === 0 ? (
          <p className="px-8 py-3 text-sm text-muted">{t("live.noSales")}</p>
        ) : (
          <ol className="flex flex-col gap-6 p-6">
            {snapshot.recentSales.map((s) => {
              const team = teamById(snapshot, s.teamId);
              const role = roleInfo(snapshot, s.roleKey);
              return (
                <li key={s.auctionPlayerId}>
                  <SoldCard
                    auctionName={snapshot.auction.name}
                    team={team}
                    name={s.fullName}
                    photoPath={s.photoPath}
                    roleLabel={role.label}
                    roleIcon={role.icon}
                    price={s.price}
                    unit={unit}
                  />
                  <DownloadLink href={`/api/auctions/${snapshot.auction.slug}/card/${s.auctionPlayerId}`}
                    className="mt-3 flex h-12 items-center justify-center gap-2 rounded-[1rem] border border-line bg-surface text-sm font-semibold text-muted hover:border-line-strong hover:text-text"
                  >
                    <Download className="size-4" aria-hidden="true" />
                    {t("live.saveCard")}
                  </DownloadLink>
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </section>
  );
}

/** Teams with purse left and squad count; each row opens to show spending, limits and a squad link. */
export function TeamsRail({ snapshot, onClose }: { snapshot: Snapshot; onClose?: () => void }) {
  const { t } = useI18n();
  const [open, setOpen] = useState<string | null>(null);
  const a = snapshot.auction;
  const unit = a.pointsUnitLabel;
  const leadingId = snapshot.floor.phase === "live" ? snapshot.floor.leadingTeamId : null;
  return (
    <section aria-labelledby="teams-title" className="flex max-h-[48rem] min-h-0 flex-col lg:h-full lg:max-h-none">
      <ColumnHeader>
        <h2 id="teams-title" className="text-[0.8125rem] font-extrabold uppercase !tracking-[0.12em] text-muted">{t("live.auctionTeams")}</h2>
        {onClose ? <PanelClose label={t("live.hideTeamsPanel")} onClose={onClose} /> : null}
      </ColumnHeader>
      <div className="min-h-0 flex-1 overflow-y-auto px-3 py-3 scrollbar-thin">
        {snapshot.teams.length === 0 ? <p className="px-3 py-6 text-sm text-muted">{t("live.noTeams")}</p> : null}
        <ol className="flex flex-col">
          {snapshot.teams.map((team, i) => {
            const isOpen = open === team.id;
            const roles = Object.entries(team.roleCounts).filter(([, n]) => n > 0);
            const c = teamColour(team.primaryColor);
            const leading = leadingId === team.id;
            return (
              <li
                key={team.id}
                className="relative mb-1.5 overflow-hidden rounded-[1rem] border border-line"
                style={{ background: `linear-gradient(100deg, ${c}${leading ? "40" : isOpen ? "30" : "1f"}, transparent 70%)`, borderColor: leading ? `${c}aa` : undefined }}
              >
                <span aria-hidden="true" className="absolute inset-y-2 left-0 w-1 rounded-r-full" style={{ background: c }} />
                <button
                  type="button"
                  aria-expanded={isOpen}
                  aria-controls={`team-${team.id}`}
                  onClick={() => setOpen(isOpen ? null : team.id)}
                  className="flex w-full items-center gap-3 px-3 py-4 text-left"
                >
                  {/* The visible text forms the button's name (WCAG 2.5.3); the hidden prefix says what it does. */}
                  <span className="sr-only">{t("live.teamDetails")} </span>
                  <span className="num w-5 shrink-0 text-center text-sm font-semibold text-faint">{i + 1}</span>
                  <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-[0.8rem] border bg-surface-2" style={{ borderColor: `${c}66` }}>
                    <TeamMark team={team} size={32} className="rounded-[0.55rem]" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.95rem] font-bold leading-tight">{team.name}</span>
                    <span className="mt-1 flex min-w-0 items-center gap-1.5 text-xs text-muted">
                      {team.ownerDisplayName ? (
                        <>
                          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-remaining" />
                          <span className="truncate">{team.ownerDisplayName}</span>
                        </>
                      ) : (
                        <span className="truncate text-[0.625rem] font-extrabold uppercase tracking-[0.14em] text-faint">{t("live.available")}</span>
                      )}
                    </span>
                  </span>
                  <span className="shrink-0 text-right">
                    <span className="num block text-[0.95rem] font-extrabold">{formatPoints(team.purseLeft)}</span>
                    <span className="num mt-0.5 block text-[0.7rem] font-semibold" style={{ color: `color-mix(in srgb, ${c} 55%, var(--text-muted))` }}>
                      {team.squadCount}/{a.squadMax}
                    </span>
                  </span>
                  <ChevronDown className={`size-4 shrink-0 text-faint transition-transform ${isOpen ? "rotate-180" : ""}`} aria-hidden="true" />
                </button>
                {isOpen ? (
                  <div id={`team-${team.id}`} className="px-3 pb-4">
                    <dl className="grid grid-cols-2 gap-2 text-sm">
                      <div className="rounded-[0.8rem] bg-surface-2 px-3 py-2">
                        <dt className={label}>{t("auction.spent")}</dt>
                        <dd className="num font-extrabold text-spent">{formatPoints(team.purseSpent)} <span className="text-xs text-muted">{unit}</span></dd>
                      </div>
                      <div className="rounded-[0.8rem] bg-surface-2 px-3 py-2">
                        <dt className={label}>{t("manager.maxBid")}</dt>
                        <dd className="num font-extrabold text-accent-text">{formatPoints(team.maxBid)} <span className="text-xs text-muted">{unit}</span></dd>
                      </div>
                      {a.maxOverseas > 0 ? (
                        <div className="rounded-[0.8rem] bg-surface-2 px-3 py-2">
                          <dt className={label}>{t("nationality.overseas")}</dt>
                          <dd className="num font-extrabold">{team.overseasCount}/{a.maxOverseas}</dd>
                        </div>
                      ) : null}
                      {roles.map(([key, n]) => (
                        <div key={key} className="rounded-[0.8rem] bg-surface-2 px-3 py-2">
                          <dt className={`${label} truncate`}>{roleInfo(snapshot, key).label}</dt>
                          <dd className="num font-extrabold">{n}</dd>
                        </div>
                      ))}
                    </dl>
                    <Link href={`/teams/${team.id}`} className="mt-3 inline-flex min-h-10 items-center text-sm font-bold text-accent-text hover:underline">
                      {t("live.viewSquad")}
                    </Link>
                  </div>
                ) : null}
              </li>
            );
          })}
        </ol>
      </div>
      <dl className="flex shrink-0 flex-wrap gap-x-5 gap-y-1 border-t border-line px-6 py-3 text-[0.6875rem] font-extrabold uppercase tracking-[0.1em]">
        <div className="flex gap-1.5">
          <dt className="text-faint">{t("live.totalSpent")}:</dt>
          <dd className="num text-[#f59e0b]">{formatPoints(snapshot.totals.spent)}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-faint">{t("live.remaining")}:</dt>
          <dd className="num text-remaining">{formatPoints(snapshot.totals.remaining)}</dd>
        </div>
        <div className="flex gap-1.5">
          <dt className="text-faint">{t("phase.sold")}:</dt>
          <dd className="num text-[#22d3ee]">{snapshot.counts.sold}</dd>
        </div>
      </dl>
    </section>
  );
}

/**
 * A sold player's card, washed in the buying team's colours as in the
 * reference room: team colour glow from below, a dot grid, the team named
 * top right, the player in heavy capitals and the price on a tab.
 */
/** Shrinks a sold card's name so its longest word fits the card on one line. */
function nameSize(name: string) {
  const longest = Math.max(0, ...name.split(/\s+/).map((w) => w.length));
  if (longest > 15) return "!text-[1.0625rem]";
  if (longest > 12) return "!text-[1.25rem]";
  if (longest > 10) return "!text-[1.4375rem]";
  return "!text-[1.625rem]";
}

function SoldCard({ auctionName, team, name, photoPath, roleLabel, roleIcon, price, unit }: {
  auctionName: string;
  team: PublicTeam | undefined;
  name: string;
  photoPath: string | null;
  roleLabel: string;
  roleIcon?: ComponentProps<typeof RoleIcon>["icon"];
  price: number;
  unit: string;
}) {
  const { t } = useI18n();
  const c = teamColour(team?.primaryColor);
  const c2 = teamColour(team?.secondaryColor ?? team?.primaryColor);
  return (
    <article
      className="relative overflow-hidden rounded-[1.75rem] border"
      style={{
        borderColor: `${c}66`,
        background: `radial-gradient(120% 75% at 50% 100%, ${c}b3, transparent 72%), radial-gradient(80% 50% at 100% 0%, ${c2}40, transparent 70%), linear-gradient(180deg, color-mix(in srgb, ${c} 22%, #0b0b0b), #0b0b0b 65%)`,
      }}
    >
      <div aria-hidden="true" className="dot-grid pointer-events-none absolute inset-0 opacity-60 [mask-image:linear-gradient(180deg,#000,transparent_70%)]" />
      {/* Tournament name across the top. */}
      <p className="relative border-b px-5 py-2.5 text-center text-[0.8125rem] font-black uppercase leading-tight tracking-[0.18em] text-white" style={{ borderColor: `${c}55`, background: `linear-gradient(90deg, transparent, ${c}55, transparent)` }}>
        {auctionName}
      </p>
      <div className="relative flex items-start justify-between gap-3 p-5">
        {team ? (
          <span className="inline-flex size-14 shrink-0 items-center justify-center rounded-[1rem] border bg-black/40" style={{ borderColor: `${c}88` }}>
            <TeamMark team={team} size={40} className="rounded-[0.7rem]" />
          </span>
        ) : <span />}
        <p className="min-w-0 text-right uppercase leading-snug">
          <span className="block text-[0.625rem] font-extrabold tracking-[0.3em] text-white/75">{t("live.boughtBy")}</span>
          <span className="block truncate text-[0.8125rem] font-extrabold tracking-[0.16em] text-white">{team?.name}</span>
        </p>
      </div>
      <div className="relative mx-auto w-40">
        <PlayerPhoto name={name} photoPath={photoPath} sizes="160px" className="!aspect-[4/5] !rounded-[1rem] !bg-black/30" />
      </div>
      <h4 className={`relative mt-4 px-5 text-center uppercase leading-[1.05] !tracking-[-0.01em] text-white ${nameSize(name)}`}>{name}</h4>
      <p className="relative mt-2 flex items-center justify-center gap-1.5 px-5 text-center text-[0.6875rem] font-extrabold uppercase tracking-[0.24em] text-white/75">
        {roleIcon ? <RoleIcon icon={roleIcon} className="size-4" /> : null}
        {roleLabel}
      </p>
      <p className="relative mx-6 mt-5 flex items-baseline justify-center gap-2 rounded-t-[1.25rem] border border-b-0 border-white/15 bg-black/55 py-3 text-white">
        <Price value={price} tick={false} className="text-[1.5rem] font-extrabold" />
        <span className="text-sm font-bold text-white/70">{unit}</span>
      </p>
    </article>
  );
}
