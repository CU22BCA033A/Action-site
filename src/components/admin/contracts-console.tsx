"use client";

import { FileSignature } from "lucide-react";
import { useState } from "react";
import { PlayerAvatar, TeamMark } from "@/components/auction/identity";
import { teamById } from "@/components/live/bits";
import { ContractPanel } from "@/components/live/contract-panel";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/field";
import { contractAction, type ContractInput } from "@/lib/admin/actions/contracts";
import type { ConsoleSnapshot } from "@/lib/admin/console-data";
import { formatPoints } from "@/lib/format";
import type { EngineResult } from "@/lib/live/types";

/**
 * Contract signings in the admin console. Requests from team owners show up
 * here as soon as they arrive. The admin sets the amount and puts the player
 * on the floor; every other team then agrees from its own console, and the
 * admin completes the signing (or cancels it).
 */
export function ContractsConsole({ snapshot, auctionId, onResult }: { snapshot: ConsoleSnapshot; auctionId: string; onResult: (res: EngineResult) => void }) {
  const [busy, setBusy] = useState(false);
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [cancel, setCancel] = useState<{ id: string; title: string; open: boolean } | null>(null);
  const f = snapshot.floor;
  const k = snapshot.contract;
  const unit = snapshot.auction.pointsUnitLabel;
  const requests = snapshot.contractRequests;
  const floorBusy = f.phase === "live" || f.phase === "paused" || f.phase === "rtm_pending";
  if (!k && requests.length === 0) return null;

  async function go(input: ContractInput) {
    if (busy) return;
    setBusy(true);
    let res: EngineResult;
    try {
      res = await contractAction(input);
    } catch {
      res = { ok: false, code: "NETWORK", message: "Could not reach the server. Nothing was changed unless the screen updates.", floor: null };
    }
    onResult(res);
    setBusy(false);
    if (res.ok) setCancel(null);
  }

  return (
    <section aria-labelledby="contracts-title" className="flex flex-col gap-3">
      <h3 id="contracts-title" className="flex items-center gap-2 text-lg">
        <FileSignature className="size-5 text-accent-text" aria-hidden="true" />
        Contract signings
        {requests.length ? (
          <span className="num inline-flex min-w-6 items-center justify-center rounded-full bg-live px-2 text-sm font-bold text-white">{requests.length}</span>
        ) : null}
      </h3>

      {k ? (
        <ContractPanel
          snapshot={snapshot}
          actions={
            <>
              <Button variant="sold" disabled={busy || k.pending > 0} onClick={() => go({ action: "complete", auctionId, contractId: k.id, expectedVersion: f.version })}>
                {k.pending > 0 ? `Waiting for ${k.pending} team${k.pending === 1 ? "" : "s"}` : "Complete signing"}
              </Button>
              <Button variant="ghost" disabled={busy} onClick={() => setCancel({ id: k.id, title: "Cancel this contract?", open: true })}>
                Cancel contract
              </Button>
            </>
          }
        />
      ) : null}

      {requests.length ? (
        <ul className="flex flex-col gap-2" aria-label="Contract requests">
          {requests.map((r) => {
            const team = teamById(snapshot, r.teamId);
            const value = amounts[r.id] ?? String(r.basePrice);
            const blocked = Boolean(k) || floorBusy;
            return (
              <li key={r.id} className="card flex flex-wrap items-center gap-3 border-[color-mix(in_srgb,var(--live)_45%,transparent)] p-3">
                <PlayerAvatar name={r.playerName} photoPath={r.photoPath} size={48} className="rounded-[var(--radius-sm)]" />
                <div className="min-w-[min(100%,12rem)] flex-1">
                  <p className="truncate font-bold">{r.playerName}</p>
                  <p className="flex items-center gap-1.5 text-sm text-muted">
                    {team ? <TeamMark team={team} size={18} className="rounded-full" /> : null}
                    <span className="truncate">{team?.name ?? "A team"} asks to sign on contract. Base {formatPoints(r.basePrice)}</span>
                  </p>
                </div>
                <label className="flex items-center gap-2 text-sm font-semibold">
                  <span>Amount ({unit})</span>
                  <Input
                    inputMode="numeric"
                    className="num w-24"
                    value={value}
                    onChange={(e) => setAmounts((m) => ({ ...m, [r.id]: e.target.value.replace(/[^\d]/g, "") }))}
                    aria-label={`Contract amount for ${r.playerName}`}
                  />
                </label>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="primary"
                    size="sm"
                    disabled={busy || blocked || value === ""}
                    title={blocked ? "Finish the player or contract on the floor first." : undefined}
                    onClick={() => go({ action: "open", auctionId, contractId: r.id, amount: Number(value), expectedVersion: f.version })}
                  >
                    Put on floor for agreement
                  </Button>
                  <Button variant="ghost" size="sm" disabled={busy} onClick={() => setCancel({ id: r.id, title: `Decline ${team?.name ?? "this team"}'s request for ${r.playerName}?`, open: true })}>
                    Decline
                  </Button>
                </div>
              </li>
            );
          })}
        </ul>
      ) : null}

      <ConfirmDialog
        open={Boolean(cancel?.open)}
        onClose={() => setCancel(null)}
        title={cancel?.title ?? ""}
        consequences={["The player stays in (or goes back to) the pool and can be auctioned normally."]}
        confirmLabel="Yes, cancel it"
        danger
        busy={busy}
        onConfirm={() => cancel && go({ action: "cancel", auctionId, contractId: cancel.id })}
      />
    </section>
  );
}
