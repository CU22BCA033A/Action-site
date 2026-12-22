"use client";

import { Timer } from "lucide-react";
import type { ReactNode } from "react";
import { useI18n } from "@/components/i18n/i18n-provider";
import { PlayerPhoto, RoleChip, TeamMark } from "@/components/auction/identity";
import { STAT_TONES } from "@/components/live/room-stage";
import { formatClock, formatPoints, formatStat } from "@/lib/format";
import type { Snapshot } from "@/lib/live/types";
import { Price, cappedText, roleInfo, teamById } from "../live/bits";

/**
 * The player on the floor for a team owner's phone: compact enough that the
 * photo, name, role, stats, current bid and the bid button all fit on one
 * screen without scrolling. The bid button sits inside the card (`action`).
 */
export function OwnerPlayerCard({
  snapshot,
  timerLeft,
  lotSeconds = null,
  action,
}: {
  snapshot: Snapshot;
  timerLeft: number | null;
  lotSeconds?: number | null;
  action: ReactNode;
}) {
  const { t } = useI18n();
  const f = snapshot.floor;
  const p = snapshot.currentPlayer;
  if (!p) return null;
  const unit = snapshot.auction.pointsUnitLabel;
  const role = roleInfo(snapshot, p.roleKey);
  const leader = teamById(snapshot, f.leadingTeamId);
  const buyer = teamById(snapshot, f.lastResultTeamId);
  const sold = f.phase === "sold";
  const unsold = f.phase === "unsold";
  const live = f.phase === "live";
  const contractTeam =
    !sold && !unsold && snapshot.contract?.auctionPlayerId === p.auctionPlayerId
      ? teamById(snapshot, snapshot.contract.teamId)
      : undefined;
  const shownTeam = sold ? buyer : leader;
  const stats = snapshot.auction.sportConfig.statFields
    .filter((s) => s.showOnCard)
    .slice(0, 4);
  const detail = [p.subRole, p.playerType, cappedText(t, p.capped), p.category]
    .filter(Boolean)
    .join(" · ");

  return (
    <article
      aria-labelledby="owner-player-name"
      className={`hud-brackets relative overflow-hidden rounded-[var(--radius-md)] border bg-[color-mix(in_srgb,var(--surface)_92%,transparent)] ${sold ? "border-sold" : unsold ? "border-unsold" : live ? "border-[color-mix(in_srgb,var(--accent-edge)_55%,transparent)]" : "border-line"}`}
    >
      <div className="flex gap-3.5 p-3.5">
        <div className="relative w-[6.5rem] shrink-0">
          <PlayerPhoto
            name={p.fullName}
            photoPath={p.photoPath}
            sizes="104px"
            priority
            className="!aspect-[4/5] border border-line"
          />
          <span className="num absolute -left-1.5 -top-1.5 inline-flex min-w-7 items-center justify-center rounded-full bg-[linear-gradient(180deg,var(--gold-from),var(--gold-to))] px-1.5 py-0.5 text-xs font-bold text-accent-ink">
            <span className="sr-only">{t("auction.playerNo")} </span>
            {p.lotNo}
          </span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            {live ? (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#c81e1e] px-2 py-0.5 text-[0.6875rem] font-bold uppercase text-white">
                <span
                  aria-hidden="true"
                  className="live-dot size-1.5 rounded-full bg-current"
                />
                {t("status.live")}
              </span>
            ) : (
              <span
                className={`rounded-full px-2 py-0.5 text-[0.6875rem] font-bold uppercase ${sold ? "bg-[#15803d] text-white" : "bg-surface-3 text-muted"}`}
              >
                {sold
                  ? t("phase.sold")
                  : unsold
                    ? t("phase.unsold")
                    : (p.setName ?? "")}
              </span>
            )}
            {live &&
            (timerLeft === null || timerLeft === 0) &&
            lotSeconds !== null ? (
              <span
                className="num inline-flex items-center gap-1 rounded-full border border-[#6d6ff2] px-2 py-0.5 text-sm font-bold text-[#a5a6ff]"
                aria-label={t("time.onPlayerFor", {
                  t: formatClock(lotSeconds),
                })}
              >
                <Timer className="size-3.5" aria-hidden="true" />
                {formatClock(lotSeconds)}
              </span>
            ) : live && timerLeft !== null ? (
              <span
                className={`num inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-sm font-bold ${timerLeft <= 5 ? "border-live text-live" : timerLeft <= 10 ? "border-warning text-warning" : "border-line text-accent-text"}`}
                aria-label={
                  timerLeft === 0
                    ? t("time.timeUp")
                    : t("time.secondsLeft", { s: timerLeft })
                }
              >
                <Timer className="size-3.5" aria-hidden="true" />
                {timerLeft}s
              </span>
            ) : null}
          </div>
          <h2
            id="owner-player-name"
            className="mt-1.5 truncate text-xl leading-tight"
          >
            {p.fullName}
          </h2>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <RoleChip
              size="sm"
              label={role.label}
              index={role.index}
              icon={role.icon}
            />
          </div>
          {detail ? (
            <p className="mt-1 truncate text-xs text-muted">{detail}</p>
          ) : null}
          <p className="mt-1 text-xs text-muted">
            {t("live.basePrice")}{" "}
            <span className="num font-semibold text-text">
              {formatPoints(p.basePrice)}
            </span>
          </p>
        </div>
      </div>

      {stats.length ? (
        <dl
          className={`grid border-y border-line ${stats.length >= 4 ? "grid-cols-4" : stats.length === 3 ? "grid-cols-3" : "grid-cols-2"}`}
        >
          {stats.map((s, i) => (
            <div
              key={s.key}
              className={`flex flex-col items-center px-1 py-2 text-center ${i ? "border-l border-line" : ""}`}
            >
              <dt className="order-2 max-w-full truncate text-[0.6875rem] text-muted">
                {s.label}
              </dt>
              <dd
                className={`num order-1 text-lg font-semibold leading-tight ${STAT_TONES[i % STAT_TONES.length]}`}
              >
                {formatStat(p.stats[s.key]) || "0"}
              </dd>
            </div>
          ))}
        </dl>
      ) : null}

      {contractTeam ? (
        <div className="px-3.5 pt-3">
          <p className="text-xs text-muted">{t("contract.team")}</p>
          <p className="mt-1 flex min-w-0 items-center gap-2.5">
            <TeamMark
              team={contractTeam}
              size={34}
              className="shrink-0 rounded-[0.6rem]"
            />
            <span className="min-w-0 truncate text-xl font-extrabold">
              {contractTeam.name}
            </span>
          </p>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-3 px-3.5 pt-3">
          <div className="min-w-0">
            <p className="text-xs text-muted">
              {sold ? t("live.soldFor") : t("live.currentBid")}
            </p>
            {sold || leader ? (
              <p className="flex items-baseline gap-1.5">
                <Price
                  value={sold ? f.lastResultPrice : f.currentPrice}
                  className={`text-3xl font-bold leading-none ${sold ? "text-remaining" : "text-gold"}`}
                />
                <span className="text-sm text-muted">{unit}</span>
              </p>
            ) : (
              <p className="text-sm text-muted">
                {unsold ? t("live.noBuyer") : t("live.noBidsYet")}
              </p>
            )}
          </div>
          {shownTeam ? (
            <span className="inline-flex min-w-0 max-w-[50%] items-center gap-2 rounded-full border border-line-strong bg-surface-2 py-1 pl-1 pr-3 text-sm font-semibold">
              <TeamMark team={shownTeam} size={26} className="rounded-full" />
              <span className="truncate">{shownTeam.shortName}</span>
            </span>
          ) : null}
        </div>
      )}

      <div className="p-3.5">{action}</div>
    </article>
  );
}
