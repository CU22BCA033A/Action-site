"use client";

import { Download, FileText, Printer, Wrench } from "lucide-react";
import { PlayerAvatar, TeamMark } from "@/components/auction/identity";
import { Badge } from "@/components/ui/badges";
import { ButtonLink, Button, buttonClass } from "@/components/ui/button";
import type { AdminPlayer, AdminTeam } from "@/lib/admin/queries";
import { formatPoints } from "@/lib/format";
import { DownloadLink } from "@/components/ui/download-link";
import { useSaleCorrection } from "./sale-correction";

export function ResultsManager({ players, teams, ctx }: { players: AdminPlayer[]; teams: AdminTeam[]; ctx: { auctionId: string; slug: string; unit: string; status: string } }) {
  const correction = useSaleCorrection({ auctionId: ctx.auctionId, unit: ctx.unit, teams });
  const done = players.filter((p) => p.status === "sold" || p.status === "retained").sort((a, b) => (b.soldPrice ?? 0) - (a.soldPrice ?? 0));
  const unsold = players.filter((p) => p.status === "unsold");
  const team = (id: string | null) => teams.find((t) => t.id === id);
  const open = correction.open;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-muted">{done.length} sold or retained, {unsold.length} unsold. Corrections recalculate both teams&apos; purses and squads together.</p>
        <div className="flex flex-wrap gap-2">
          <DownloadLink href={`/api/auctions/${ctx.slug}/export/results`} className={buttonClass("secondary", "md")}><Download className="size-4" aria-hidden="true" />Results CSV</DownloadLink>
          <DownloadLink href={`/api/auctions/${ctx.slug}/export/results-pdf`} className={buttonClass("secondary", "md")}><FileText className="size-4" aria-hidden="true" />Results PDF</DownloadLink>
          <DownloadLink href={`/api/auctions/${ctx.slug}/export/squads-pdf`} className={buttonClass("secondary", "md")}><FileText className="size-4" aria-hidden="true" />Squads PDF</DownloadLink>
          <ButtonLink href={`/admin/auctions/${ctx.auctionId}/results/print`} target="_blank" icon={<Printer className="size-4" aria-hidden="true" />}>Print or save as PDF</ButtonLink>
        </div>
      </div>
      <ul className="mt-5 divide-y divide-line rounded-[var(--radius-md)] border border-line bg-surface">
        {done.length === 0 ? <li className="p-4 text-muted">Nothing sold yet.</li> : null}
        {done.map((p) => {
          const tm = team(p.soldToTeamId);
          return (
            <li key={p.auctionPlayerId} className="flex flex-wrap items-center gap-3 p-3">
              <PlayerAvatar name={p.fullName} photoPath={p.photoPath} size={40} className="rounded-[var(--radius-sm)]" />
              <div className="min-w-[min(100%,12rem)] flex-1">
                <p className="truncate font-semibold"><span className="num mr-2 text-xs text-info">#{p.lotNo}</span>{p.fullName}</p>
                <p className="text-xs text-muted">{p.status === "retained" ? "Retained" : "Sold"}</p>
              </div>
              {tm ? (
                <span className="flex min-w-0 max-w-full items-center gap-2 text-sm font-semibold uppercase">
                  <TeamMark team={tm} size={28} className="rounded-[var(--radius-xs)]" /> {tm.name}
                </span>
              ) : null}
              <span className="num w-24 text-right text-lg font-bold text-accent-text">{formatPoints(p.soldPrice)}</span>
              <div className="flex flex-wrap gap-1">
                <Button size="sm" onClick={() => open(p, "price")} icon={<Wrench className="size-4" aria-hidden="true" />}>Price</Button>
                <Button size="sm" onClick={() => open(p, "move")}>Move team</Button>
                <Button size="sm" variant="ghost" onClick={() => open(p, "return")}>Revoke sale</Button>
              </div>
            </li>
          );
        })}
      </ul>
      {unsold.length ? (
        <section className="mt-6">
          <h2 className="text-xl">Unsold</h2>
          <ul className="mt-2 flex flex-wrap gap-2">
            {unsold.map((p) => <li key={p.auctionPlayerId}><Badge tone="unsold">#{p.lotNo} {p.fullName}</Badge></li>)}
          </ul>
        </section>
      ) : null}

      {correction.dialog}
    </div>
  );
}
