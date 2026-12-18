import Link from "next/link";
import { TeamMark } from "@/components/auction/identity";
import { ScrambleText } from "@/components/fx/scramble-text";
import { TiltCard } from "@/components/fx/tilt-card";
import { formatPoints } from "@/lib/format";
import { getT } from "@/lib/i18n/server";
import type { PublicTeam } from "@/lib/live/types";

/** Every team of the featured auction at a glance: purse left and how much is spent. */
export async function TeamsGrid({ teams, slug, unit }: { teams: PublicTeam[]; slug: string; unit: string }) {
  const { t } = await getT();
  if (!teams.length) return null;
  return (
    <section className="border-b border-line" aria-labelledby="teams-grid-title">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <ScrambleText as="h2" id="teams-grid-title" text={t("home.teamStats")} className="text-xl sm:text-2xl" />
          <Link href={`/auctions/${slug}/teams`} className="text-sm font-semibold text-accent-text transition-colors hover:text-text">
            {t("live.tab.teams")}
          </Link>
        </div>
        <ul data-reveal className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {teams.map((team) => {
            const spentPct = team.purseTotal > 0 ? Math.min(100, Math.round((team.purseSpent / team.purseTotal) * 100)) : 0;
            return (
              <li key={team.id}>
                <TiltCard className="card flex h-full flex-col gap-4 p-4">
                <div className="flex items-center gap-3">
                  <TeamMark team={team} size={44} className="rounded-[var(--radius-sm)]" />
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{team.name}</p>
                    <p className="text-xs text-muted">{t("home.playersAcquired", { n: team.squadCount })}</p>
                  </div>
                </div>
                <div>
                  <p className="flex items-baseline justify-between gap-2">
                    <span className="text-xs text-muted">{t("home.remaining")}</span>
                    <span className="num text-lg font-semibold">
                      {formatPoints(team.purseLeft)} <span className="text-xs font-normal text-muted">{unit}</span>
                    </span>
                  </p>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-surface-3" role="presentation">
                    <div className="h-full rounded-full bg-accent" style={{ width: `${spentPct}%` }} />
                  </div>
                </div>
                </TiltCard>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
