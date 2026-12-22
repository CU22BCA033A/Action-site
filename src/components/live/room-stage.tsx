"use client";

import { Eye, ListOrdered } from "lucide-react";
import Link from "next/link";
import { useI18n } from "@/components/i18n/i18n-provider";
import { PlayerPhoto, TeamMark } from "@/components/auction/identity";
import { LogoMark } from "@/components/brand/logo";
import { RoleIcon } from "@/components/auction/role-icon";
import { formatClock, formatPoints, formatStat } from "@/lib/format";
import type { Snapshot } from "@/lib/live/types";
import { Price, cappedText, roleInfo, teamById } from "./bits";

const LABEL = "text-[0.6875rem] font-extrabold uppercase tracking-[0.14em] text-faint";
/** Stat colours from the reference room: white, amber, orange, purple. */
export const STAT_TONES = ["text-text", "text-[#f5b83d]", "text-[#f97316]", "text-[#c084fc]"];

/**
 * Round clock. While the bid timer runs it counts down (green, amber under
 * 10 seconds, red under 5). Once it reaches zero, or with no bid timer,
 * bidding stays open and it counts up the time spent on this player.
 */
function TimerRing({ left, elapsed }: { left: number | null; elapsed: number | null }) {
  const { t } = useI18n();
  if (left === null || left === 0) {
    if (elapsed === null) return null;
    const clock = formatClock(elapsed);
    return (
      <div
        role="timer"
        aria-label={t("time.onPlayerFor", { t: clock })}
        className="flex size-[3.5rem] shrink-0 flex-col items-center justify-center rounded-full border-2 @[48rem]:size-[4rem] border-[#6d6ff2] bg-[#6d6ff2]/10 leading-none text-[#a5a6ff]"
      >
        <span aria-hidden="true" className={`num font-extrabold ${clock.length > 5 ? "text-[0.7rem] @[48rem]:text-[0.8rem]" : "text-[0.95rem] @[48rem]:text-[1.05rem]"}`}>{clock}</span>
        <span aria-hidden="true" className="mt-0.5 max-w-[3.25rem] truncate text-[0.45rem] font-extrabold uppercase tracking-[0.1em]">{t("time.onPlayer")}</span>
      </div>
    );
  }
  const tone = left <= 5 ? "border-[#ef4444] bg-[#ef4444]/10 text-[#f87171]" : left <= 10 ? "border-[#f59e0b] bg-[#f59e0b]/10 text-[#fbbf24]" : "border-[#16a34a] bg-[#16a34a]/10 text-[#22c55e]";
  return (
    <div
      role="timer"
      aria-label={left === 0 ? t("time.timeUp") : t("time.secondsLeft", { s: left })}
      className={`flex size-[3.5rem] shrink-0 flex-col items-center justify-center rounded-full border-2 @[48rem]:size-[4rem] leading-none ${tone}`}
    >
      <span aria-hidden="true" className="num text-[1.125rem] font-extrabold @[48rem]:text-[1.25rem]">{left}</span>
      <span aria-hidden="true" className="mt-0.5 text-[0.5rem] font-extrabold uppercase tracking-[0.14em]">sec</span>
    </div>
  );
}

/**
 * The player on the floor, matching the owner's reference: a card with a
 * green timer line along its top edge, the photo beside role pills, a large
 * name, a four-stat strip, the current bid with the bidding team's badge and
 * a countdown ring, and a read-only bar at the bottom.
 */
export function RoomStage({ snapshot, timerLeft, lotSeconds = null, action }: { snapshot: Snapshot; timerLeft: number | null; lotSeconds?: number | null; action?: React.ReactNode }) {
  const { t } = useI18n();
  const f = snapshot.floor;
  const p = snapshot.currentPlayer;
  if (!p) return null;
  const a = snapshot.auction;
  const unit = a.pointsUnitLabel;
  const role = roleInfo(snapshot, p.roleKey);
  const leader = teamById(snapshot, f.leadingTeamId);
  const buyer = teamById(snapshot, f.lastResultTeamId);
  const sold = f.phase === "sold";
  const unsold = f.phase === "unsold";
  const live = f.phase === "live";
  // A contract signing on the floor: the card shows the team asking, instead of a bid.
  const contractTeam = !sold && snapshot.contract?.auctionPlayerId === p.auctionPlayerId ? teamById(snapshot, snapshot.contract.teamId) : undefined;
  const shownTeam = sold ? buyer : (contractTeam ?? leader);
  const stats = a.sportConfig.statFields.filter((s) => s.showOnCard).slice(0, 4);
  const total = a.bidTimerSeconds ?? 0;
  const timerShown = live && timerLeft !== null && total > 0;
  // The card is graded in the colours of the team bidding (or the buyer once sold); indigo and violet before any bid.
  const hex = (v: string | undefined | null) => (v && /^#[0-9a-f]{6}$/i.test(v) ? v : null);
  const c1 = hex(shownTeam?.primaryColor) ?? "#6d6ff2";
  const c2 = hex(shownTeam?.secondaryColor) ?? (shownTeam ? c1 : "#8b5cf6");
  const barPct = timerShown ? Math.max(0, Math.min(100, ((timerLeft ?? 0) / total) * 100)) : sold ? 100 : 0;

  return (
    <article
      aria-labelledby="stage-name"
      className="@container relative isolate flex flex-col mx-auto w-full max-w-[56rem] overflow-hidden rounded-[2rem] border bg-surface lg:shrink-0"
      style={{ borderColor: `${c1}55`, boxShadow: `0 30px 80px -40px ${c1}aa, 0 0 0 1px ${c2}1f inset` }}
    >
      {/* Team colour grade and jersey stripes. Re-keyed so a new leader fades in. */}
      <div key={shownTeam?.id ?? "none"} aria-hidden="true" className="stage-tint pointer-events-none absolute inset-0 -z-10">
        <div className="absolute inset-0" style={{ backgroundImage: `linear-gradient(125deg, ${c1}59 0%, ${c1}1f 34%, transparent 60%), radial-gradient(75% 70% at 100% 100%, ${c2}4d, transparent 62%)` }} />
        <div className="absolute inset-0 [mask-image:linear-gradient(115deg,black,transparent_55%)]" style={{ backgroundImage: `repeating-linear-gradient(115deg, ${c2}14 0 2px, transparent 2px 16px)` }} />
        <div className="absolute inset-x-0 top-0 h-px" style={{ background: `linear-gradient(90deg, transparent, ${c1}, ${c2}, transparent)` }} />
      </div>

      {/* Broadcast strip: the AuctionX emblem, the auction and the lot. */}
      <div className="flex items-center gap-3 px-5 pt-3 @[32rem]:px-7 @[52rem]:px-9">
        <LogoMark className="size-8" />
        <p className="min-w-0 truncate text-sm font-black uppercase tracking-[0.14em] text-white @[48rem]:text-base">{a.name}</p>
        <span className="ml-auto h-px min-w-6 flex-1" style={{ background: `linear-gradient(90deg, ${c1}66, transparent)` }} aria-hidden="true" />
        <p className="num shrink-0 text-xs font-extrabold uppercase tracking-[0.14em]" style={{ color: c1 === "#6d6ff2" ? "#a5a6ff" : undefined }}>
          {t("live.lot", { n: p.lotNo })}
        </p>
      </div>
      {/* Phones have no room header row, so base price and bidder sit here. */}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-line px-5 py-3 lg:hidden">
        <p className="flex items-baseline gap-2">
          <span className={LABEL}>{t("live.basePrice")}:</span>
          <span className="num font-extrabold">{formatPoints(p.basePrice)}</span>
        </p>
        <p className="ml-auto flex min-w-0 items-center gap-2">
          <span className={LABEL}>{sold ? t("live.boughtBy") : contractTeam ? t("contract.team") : t("live.bidder")}:</span>
          <span className="truncate font-extrabold uppercase">{shownTeam ? shownTeam.shortName : unsold ? t("phase.unsold") : t("common.none")}</span>
        </p>
      </div>

      <div className="mt-3 h-1 shrink-0" aria-hidden="true">
        <div className="h-full rounded-r-full bg-[#22c55e] transition-[width] duration-300 ease-linear" style={{ width: `${barPct}%` }} />
      </div>

      <div className="grid grid-cols-[minmax(0,1fr)] items-center gap-6 px-5 py-6 @[32rem]:grid-cols-[minmax(0,13rem)_minmax(0,1fr)] @[32rem]:px-7 @[42rem]:grid-cols-[minmax(0,16rem)_minmax(0,1fr)] @[42rem]:gap-8 @[48rem]:grid-cols-[minmax(0,18rem)_minmax(0,1fr)] @[52rem]:px-9 [@media(min-height:820px)]:py-8">
        {/* Photo in a frame lit in the colour of the team that is bidding (gold before any bid, green once sold). */}
        <div className="relative mx-auto w-full max-w-[18rem] self-center @[32rem]:max-w-none">
          <div
            className="mx-auto rounded-[2rem] p-[3px] lg:max-w-[min(100%,calc((100dvh-26rem)*0.8))]"
            style={{ background: `linear-gradient(160deg, ${c1}, ${c1}33 38%, ${c2}55 62%, ${c2})`, boxShadow: `0 24px 60px -24px ${c1}aa` }}
          >
            <div className="relative overflow-hidden rounded-[calc(2rem-3px)]" style={{ background: `radial-gradient(85% 65% at 50% 100%, ${c1}66, ${c2}22 55%, #121212 78%)` }}>
              <PlayerPhoto name={p.fullName} photoPath={p.photoPath} priority sizes="(min-width: 768px) 300px, 80vw" className="!aspect-[4/5] !rounded-none !bg-transparent" />
              <div aria-hidden="true" className="pointer-events-none absolute inset-x-0 bottom-0 h-1/3 bg-[linear-gradient(180deg,transparent,rgb(0_0_0/0.75))]" />
              <div className="absolute inset-x-4 bottom-4 flex items-end justify-between gap-2">
                <span className="num rounded-full border border-white/15 bg-black/55 px-3 py-1 text-sm font-extrabold text-white">#{p.lotNo}</span>
                {p.setName ? <span className="truncate rounded-full border border-white/15 bg-black/55 px-3 py-1 text-xs font-extrabold uppercase tracking-[0.12em] text-white">{p.setName}</span> : null}
              </div>
              {sold || unsold ? (
                <span
                  aria-hidden="true"
                  className={`stage-stamp absolute left-1/2 top-[38%] -translate-x-1/2 -translate-y-1/2 -rotate-12 rounded-xl border-[3px] bg-black/55 px-5 py-1.5 text-[1.75rem] font-black uppercase tracking-[0.12em] @[42rem]:text-[2.25rem] ${sold ? "border-[#22c55e] text-[#4ade80]" : "border-[#ef4444] text-[#f87171]"}`}
                  style={sold ? { boxShadow: `0 0 30px ${c1}88` } : undefined}
                >
                  {sold ? t("phase.sold") : t("phase.unsold")}
                </span>
              ) : null}
              {live ? (
                <span className="absolute left-4 top-4 inline-flex items-center gap-1.5 rounded-full bg-[#c81e1e] px-2.5 py-1 text-[0.6875rem] font-extrabold uppercase text-white">
                  <span aria-hidden="true" className="live-dot size-1.5 rounded-full bg-current" />
                  {t("status.live")}
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div className="flex min-w-0 flex-col justify-center">
          <ul className="flex flex-wrap gap-2" aria-label={t("register.role")}>
            <li className="rounded-full border border-[#3b82f6]/40 bg-[#3b82f6]/10 inline-flex items-center gap-1.5 px-3 py-1.5 text-[0.6875rem] font-extrabold uppercase tracking-[0.08em] text-[#60a5fa]">
              {role.icon ? <RoleIcon icon={role.icon} className="size-5 -my-1" /> : null}
              {role.label}
              {p.subRole ? ` · ${p.subRole}` : ""}
            </li>
            {p.playerType ? (
              <li className="rounded-full border border-[#a855f7]/40 bg-[#a855f7]/10 px-3 py-1.5 text-[0.6875rem] font-extrabold uppercase tracking-[0.08em] text-[#c084fc]">
                {p.playerType}
              </li>
            ) : null}
            {cappedText(t, p.capped) ? (
              <li className="rounded-full border border-[#f59e0b]/40 bg-[#f59e0b]/10 px-3 py-1.5 text-[0.6875rem] font-extrabold uppercase tracking-[0.08em] text-[#fbbf24]">
                {cappedText(t, p.capped)}
              </li>
            ) : null}
            {p.category ? <li className="rounded-full border border-line-strong px-3 py-1.5 text-[0.6875rem] font-extrabold uppercase tracking-[0.08em] text-muted">{p.category}</li> : null}
            <li className="rounded-full border border-[#3ee6c8]/35 bg-[#3ee6c8]/10 px-3 py-1.5 text-[0.6875rem] font-extrabold uppercase tracking-[0.08em] text-teal">
              {t("live.basePrice")} {formatPoints(p.basePrice)}
            </li>
          </ul>

          <h2 id="stage-name" className="mt-4 text-[1.75rem] font-extrabold leading-[1.08] tracking-[-0.025em] @[48rem]:text-[2.25rem]">
            {p.fullName}
          </h2>
          <span aria-hidden="true" className="mt-2.5 block h-1 w-20 rounded-full" style={{ background: `linear-gradient(90deg, ${c1}, ${c2})` }} />

          {stats.length ? (
            <dl className="mt-4 grid grid-cols-2 overflow-hidden rounded-[1rem] border border-line bg-[rgb(10_10_12/0.6)] @[46rem]:grid-cols-4">
              {stats.map((s, i) => (
                <div key={s.key} className={`relative flex flex-col items-center px-2 py-2.5 ${i % 2 === 1 ? "border-l border-line" : ""} ${i >= 2 ? "border-t border-line @[46rem]:border-t-0" : ""} ${i === 2 ? "@[46rem]:border-l" : ""}`}>
                  <dt className="order-1 max-w-full truncate text-[0.5625rem] font-extrabold uppercase tracking-[0.12em] text-faint">{s.label}</dt>
                  <dd className={`num order-2 mt-1.5 whitespace-nowrap text-[1.25rem] font-bold leading-none ${STAT_TONES[i % STAT_TONES.length]}`}>{formatStat(p.stats[s.key]) || "0"}</dd>
                </div>
              ))}
            </dl>
          ) : null}

          <div
            className="mt-4 flex items-center justify-between gap-3 rounded-[1.125rem] border px-4 py-3 @[52rem]:px-5"
            style={{ borderColor: `${c1}66`, background: `linear-gradient(135deg, ${c1}33, ${c2}14 55%, rgb(10 10 12 / 0.5))` }}
          >
            <div className="min-w-0">
              <p className={LABEL}>{sold ? t("live.soldFor") : contractTeam ? t("contract.team") : t("live.currentBid")}</p>
              {contractTeam ? (
                <p className="mt-1.5 flex min-w-0 items-center gap-3">
                  <TeamMark team={contractTeam} size={44} className="shrink-0 rounded-[0.75rem] border-2 border-white/40" />
                  <span className="min-w-0 truncate text-[1.5rem] font-extrabold leading-tight @[52rem]:text-[1.75rem]">{contractTeam.name}</span>
                </p>
              ) : sold || leader ? (
                <div className="mt-1.5 flex flex-wrap items-center gap-2.5">
                  <p className={`flex items-baseline gap-2 whitespace-nowrap ${sold ? "text-[#22c55e]" : "text-text"}`}>
                    <Price value={sold ? f.lastResultPrice : f.currentPrice} className="text-[1.625rem] font-extrabold leading-none tracking-[-0.02em] @[52rem]:text-[1.875rem]" />
                    <span className="text-base font-extrabold">{unit}</span>
                  </p>
                  {shownTeam ? (
                    <span className="inline-flex items-center gap-2 rounded-[0.625rem] border py-1 pl-1 pr-2.5 text-xs font-extrabold text-white" style={{ borderColor: `${c2}88`, background: `linear-gradient(135deg, ${c1}cc, ${c2}99)` }}>
                      <TeamMark team={shownTeam} size={20} className="rounded-[0.375rem]" />
                      {shownTeam.shortName}
                    </span>
                  ) : null}
                </div>
              ) : (
                <p className="mt-1.5 flex items-baseline gap-2 whitespace-nowrap">
                  <span className="num text-[1.625rem] font-extrabold leading-none tracking-[-0.02em]">{unsold ? "-" : "0"}</span>
                  <span className="text-base font-extrabold">{unsold ? t("phase.unsold") : unit}</span>
                </p>
              )}
            </div>
            {live ? <TimerRing left={timerShown ? timerLeft : null} elapsed={lotSeconds} /> : null}
          </div>
        </div>
      </div>

      <div className="flex gap-4 border-t border-line p-4 @[32rem]:gap-5 @[32rem]:px-7 @[52rem]:px-10 [@media(min-height:820px)]:py-6">
        {action ?? (
          <p className="flex min-h-16 flex-1 items-center justify-center gap-3 rounded-[1.25rem] border border-line bg-surface-2 px-4 text-center text-sm font-extrabold uppercase tracking-[0.12em] text-faint @[32rem]:text-base [@media(min-height:820px)]:min-h-[5rem]">
            <Eye className="size-5 shrink-0" aria-hidden="true" />
            {t("live.spectator")}
          </p>
        )}
        <Link
          href={`/auctions/${a.slug}/results`}
          aria-label={t("live.tab.results")}
          title={t("live.tab.results")}
          target={action ? "_blank" : undefined}
          className="inline-flex size-16 shrink-0 items-center justify-center rounded-[1.25rem] border border-line bg-surface-2 text-muted hover:border-line-strong hover:text-text [@media(min-height:820px)]:size-[5rem]"
        >
          <ListOrdered className="size-6" aria-hidden="true" />
        </Link>
      </div>
    </article>
  );
}
