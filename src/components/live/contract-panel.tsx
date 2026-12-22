"use client";

import { Check, FileSignature } from "lucide-react";
import { TeamMark } from "@/components/auction/identity";
import { useI18n } from "@/components/i18n/i18n-provider";
import { formatPoints } from "@/lib/format";
import type { Snapshot } from "@/lib/live/types";
import { teamById } from "./bits";

/**
 * A contract signing on the floor: who asked, the amount the admin set, and
 * which teams have agreed so far. Owners of the other teams get an
 * "I agree" button; the admin gets the controls through `actions`.
 */
export function ContractPanel({
  snapshot,
  meTeamId,
  busy = false,
  onAgree,
  actions,
}: {
  snapshot: Snapshot;
  meTeamId?: string;
  busy?: boolean;
  onAgree?: () => void;
  actions?: React.ReactNode;
}) {
  const { t } = useI18n();
  const k = snapshot.contract;
  if (!k) return null;
  const team = teamById(snapshot, k.teamId);
  const p = snapshot.currentPlayer?.auctionPlayerId === k.auctionPlayerId ? snapshot.currentPlayer : null;
  const others = snapshot.teams.filter((x) => x.id !== k.teamId);
  const agreed = new Set(k.agreedTeamIds);
  const unit = snapshot.auction.pointsUnitLabel;
  const mine = meTeamId === k.teamId;
  const iAgreed = meTeamId ? agreed.has(meTeamId) : false;
  const c1 = team?.primaryColor ?? "var(--accent)";

  return (
    <section
      aria-labelledby={`contract-${k.id}`}
      aria-live="polite"
      className="relative overflow-hidden rounded-[1.5rem] border-2 p-4 sm:p-5"
      style={{ borderColor: c1, background: `linear-gradient(135deg, color-mix(in srgb, ${c1} 26%, var(--surface)) 0%, var(--surface) 65%)` }}
    >
      <div className="flex flex-wrap items-center gap-3">
        <span className="inline-flex size-11 shrink-0 items-center justify-center rounded-[0.8rem] bg-[color-mix(in_srgb,var(--text)_10%,transparent)]">
          <FileSignature className="size-6" aria-hidden="true" />
        </span>
        <div className="min-w-[min(100%,13rem)] flex-1">
          <p className="text-xs font-extrabold uppercase tracking-[0.14em] text-muted">{t("contract.onFloor")}</p>
          <h2 id={`contract-${k.id}`} className="text-lg font-extrabold normal-case leading-tight tracking-normal sm:text-xl">
            {t("contract.headline", { player: p?.fullName ?? t("contract.thisPlayer"), team: team?.name ?? "" })}
          </h2>
        </div>
        <p className="num shrink-0 rounded-[0.9rem] border border-line-strong bg-surface px-4 py-2 text-2xl font-extrabold">
          {formatPoints(k.amount)} <span className="text-sm font-bold text-muted">{unit}</span>
        </p>
      </div>

      <p className="mt-4 text-sm font-bold">
        {k.pending === 0 ? t("contract.allAgreed") : t("contract.progress", { agreed: agreed.size, total: others.length })}
      </p>
      <ul className="mt-2 flex flex-wrap gap-2">
        {others.map((x) => {
          const ok = agreed.has(x.id);
          return (
            <li
              key={x.id}
              className={`inline-flex min-h-9 items-center gap-2 rounded-full border px-2 py-1 pr-3 text-sm font-bold ${ok ? "border-sold bg-[color-mix(in_srgb,var(--sold)_16%,transparent)]" : "border-line text-muted"}`}
            >
              <TeamMark team={x} size={24} className="rounded-full" />
              <span className="max-w-[10rem] truncate">{x.shortName || x.name}</span>
              {ok ? <Check className="size-4 text-remaining" aria-label={t("contract.agreed")} /> : <span className="sr-only">{t("contract.waiting")}</span>}
            </li>
          );
        })}
      </ul>

      {meTeamId ? (
        <div className="mt-4">
          {mine ? (
            <p className="text-sm font-semibold text-muted">{t("contract.yours")}</p>
          ) : iAgreed ? (
            <p className="inline-flex items-center gap-2 text-sm font-bold text-remaining">
              <Check className="size-4" aria-hidden="true" />
              {t("contract.youAgreed")}
            </p>
          ) : (
            <button
              type="button"
              onClick={onAgree}
              disabled={busy}
              aria-busy={busy || undefined}
              className="flex min-h-14 w-full items-center justify-center gap-2 rounded-[1rem] border border-[#0f7a3e] bg-[linear-gradient(180deg,#2bd06f_0%,#16b85a_50%,#0f9a49_100%)] px-4 text-lg font-extrabold text-[#04230f] disabled:opacity-60"
            >
              <Check className="size-5" aria-hidden="true" />
              {busy ? t("contract.sending") : t("contract.agree")}
            </button>
          )}
        </div>
      ) : null}
      {actions ? <div className="mt-4 flex flex-wrap gap-2">{actions}</div> : null}
    </section>
  );
}
