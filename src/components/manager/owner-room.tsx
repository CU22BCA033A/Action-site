"use client";

import { Radio } from "lucide-react";
import type { ReactNode } from "react";
import { useI18n } from "@/components/i18n/i18n-provider";
import { TeamMark } from "@/components/auction/identity";
import { formatPoints } from "@/lib/format";
import type { Snapshot } from "@/lib/live/types";
import { teamById } from "../live/bits";
import { ActivityFeed, TeamsRail } from "../live/live-view";
import { PanelResizeHandle, usePanelWidths } from "../live/panel-resize";
import { RoomStage } from "../live/room-stage";

/**
 * A team owner's room on a computer or tablet: the same three columns as the
 * public room (auction teams, the player, live activity), with the owner's
 * PLACE BID button inside the player card where viewers see
 * "Spectator view (read only)". Phones use the compact card instead.
 */
export function OwnerRoom({ snapshot, timerLeft, lotSeconds = null, bid, below }: { snapshot: Snapshot; timerLeft: number | null; lotSeconds?: number | null; bid: ReactNode; below: ReactNode }) {
  const { t } = useI18n();
  const widths = usePanelWidths();
  const f = snapshot.floor;
  const p = snapshot.currentPlayer;
  const unit = snapshot.auction.pointsUnitLabel;
  const finished = f.phase === "sold" || f.phase === "unsold";
  const leader = finished ? null : teamById(snapshot, f.leadingTeamId);
  const buyer = teamById(snapshot, f.lastResultTeamId);
  const contractTeam = !finished && snapshot.contract && p?.auctionPlayerId === snapshot.contract.auctionPlayerId ? teamById(snapshot, snapshot.contract.teamId) : undefined;
  const label = "text-[0.6875rem] font-extrabold uppercase tracking-[0.14em] text-faint";

  return (
    <div style={widths.style} className="hidden min-h-0 flex-1 lg:grid lg:grid-cols-[min(var(--teams-w,clamp(19.5rem,20.75vw,26rem)),32vw)_minmax(0,1fr)] xl:grid-cols-[min(var(--teams-w,clamp(19.5rem,20.75vw,26rem)),32vw)_minmax(0,1fr)_min(var(--activity-w,clamp(19.5rem,20.75vw,26rem)),32vw)]">
      <div className="relative min-h-0 min-w-0 border-r border-line">
        <TeamsRail snapshot={snapshot} />
        <PanelResizeHandle side="teams" label={t("live.resizeTeams")} value={widths.widths.teams} onChange={(px) => widths.set("teams", px)} className="lg:block" />
      </div>
      <div className="flex min-h-0 min-w-0 flex-col">
        <div className="flex h-[4.25rem] shrink-0 items-center gap-6 border-b border-line px-6">
          <p className="flex items-baseline gap-2">
            <span className={label}>{t("live.basePrice")}:</span>
            <span className="num text-xl font-extrabold">{p && !finished ? formatPoints(p.basePrice) : "-"}</span>
            {p && !finished ? <span className="text-sm font-semibold text-muted">{unit}</span> : null}
          </p>
          <p className="ml-auto flex min-w-0 items-center gap-2 border-l border-line pl-6">
            {contractTeam ? (
              <>
                <span className={label}>{t("contract.team")}:</span>
                <span className="truncate text-base font-extrabold">{contractTeam.name}</span>
              </>
            ) : (
              <>
                <span className={label}>{t("live.bidder")}:</span>
                <span className={`truncate ${leader ? "text-base font-extrabold" : "text-sm font-semibold text-muted"}`}>{leader ? leader.name : t("live.noBidsYet")}</span>
              </>
            )}
          </p>
        </div>
        <div className="flex min-h-0 flex-1 flex-col gap-4 overflow-y-auto px-6 py-4 [@media(min-height:820px)]:py-6 2xl:px-10 2xl:[@media(min-height:820px)]:py-8">
          {p && !finished ? (
            <RoomStage snapshot={snapshot} timerLeft={timerLeft} lotSeconds={lotSeconds} action={bid} />
          ) : (
            <section aria-live="polite" className="flex min-h-96 flex-1 flex-col items-center justify-center gap-4 rounded-[2rem] border border-line bg-surface px-6 py-16 text-center">
              <span className="inline-flex size-24 items-center justify-center rounded-full bg-surface-2 text-muted">
                <Radio className="size-11" aria-hidden="true" />
              </span>
              <h2 className="text-3xl">{t("live.waitingTitle")}</h2>
              <p className="max-w-sm text-muted">{t("live.waitingBody")}</p>
              {p && f.phase === "sold" && buyer ? (
                <p className="mt-2 inline-flex max-w-full items-center gap-2 rounded-full border border-line-strong bg-surface-2 px-4 py-2 text-sm">
                  <TeamMark team={buyer} size={22} className="rounded-full" />
                  <span className="min-w-0 truncate">{t("live.announceSold", { player: p.fullName, team: buyer.name, price: formatPoints(f.lastResultPrice), unit })}</span>
                </p>
              ) : p && f.phase === "unsold" ? (
                <p className="mt-2 rounded-full border border-line-strong bg-surface-2 px-4 py-2 text-sm">{t("live.announceUnsold", { player: p.fullName })}</p>
              ) : null}
            </section>
          )}
          {below}
        </div>
      </div>
      <div className="relative hidden min-h-0 min-w-0 border-l border-line xl:block">
        <ActivityFeed snapshot={snapshot} />
        <PanelResizeHandle side="activity" label={t("live.resizeActivity")} value={widths.widths.activity} onChange={(px) => widths.set("activity", px)} className="xl:block" />
      </div>
    </div>
  );
}
