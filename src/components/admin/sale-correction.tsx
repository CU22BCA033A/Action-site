"use client";

import { useState } from "react";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Field, Input, Select, SelectWrap } from "@/components/ui/field";
import { correctResultAction } from "@/lib/admin/actions/results";
import { formatPoints } from "@/lib/format";
import { useAdminAction } from "./use-admin-action";

export type CorrectionKind = "price" | "move" | "return";
type SoldPlayer = { auctionPlayerId: string; fullName: string; soldPrice: number | null; soldToTeamId: string | null };
type TeamLite = { id: string; name: string; purseTotal: number; purseSpent: number };

/**
 * After a sale the admin can change the price, move the player to another
 * team, or revoke the sale (points back to the team, the sale's bids
 * cancelled, the player back in the pool to be auctioned again). Every
 * change goes through the correct_sale RPC and needs a reason.
 */
export function useSaleCorrection({ auctionId, unit, teams }: { auctionId: string; unit: string; teams: TeamLite[] }) {
  const [target, setTarget] = useState<{ p: SoldPlayer; kind: CorrectionKind } | null>(null);
  const [price, setPrice] = useState("");
  const [teamId, setTeamId] = useState("");
  const run = useAdminAction(correctResultAction);
  const team = (id: string | null) => teams.find((t) => t.id === id);

  const open = (p: SoldPlayer, kind: CorrectionKind) => {
    run.reset();
    setPrice(String(p.soldPrice ?? 0));
    setTeamId(teams.find((t) => t.id !== p.soldToTeamId)?.id ?? "");
    setTarget({ p, kind });
  };
  const t = target;
  const from = t ? team(t.p.soldToTeamId) : undefined;
  const to = team(teamId);

  const dialog = (
    <ConfirmDialog
      open={t !== null}
      onClose={() => setTarget(null)}
      title={t ? (t.kind === "price" ? `Change the price for ${t.p.fullName}` : t.kind === "move" ? `Move ${t.p.fullName} to another team` : `Revoke the sale of ${t.p.fullName}`) : ""}
      consequences={
        !t ? [] :
        t.kind === "price" ? [`${from?.name ?? "The team"}'s spent purse changes by the difference.`, "Refused if the new price would take the team over its purse."] :
        t.kind === "move" ? [`${from?.name ?? "The old team"} gets ${formatPoints(t.p.soldPrice)} back and loses the player.`, `${to?.name ?? "The new team"} pays the price below and gains the player.`, "Refused if the new team cannot afford it."] :
        [`${from?.name ?? "The team"} gets ${formatPoints(t.p.soldPrice)} ${unit} back and loses the player.`, "The old bids for this player are cancelled.", "The player goes back to the pool. Put them on the floor from the console to auction them again."]
      }
      confirmLabel={t?.kind === "return" ? "Revoke sale" : "Save correction"}
      danger={t?.kind === "return"}
      requireReason
      busy={run.pending}
      error={run.result && !run.result.ok ? run.result.error : null}
      onConfirm={(reason) =>
        t &&
        run.run(
          { auctionId, auctionPlayerId: t.p.auctionPlayerId, action: t.kind, price: t.kind === "return" ? null : Number(price), teamId: t.kind === "move" ? teamId : null, reason },
          (r) => {
            if (r.ok) setTarget(null);
          },
        )
      }
    >
      {t && t.kind !== "return" ? (
        <div className="grid gap-3 sm:grid-cols-2">
          {t.kind === "move" ? (
            <Field name="c-team" label="New team">
              <SelectWrap>
                <Select id="f-c-team" value={teamId} onChange={(e) => setTeamId(e.target.value)}>
                  {teams.filter((x) => x.id !== t.p.soldToTeamId).map((x) => <option key={x.id} value={x.id}>{x.name} ({formatPoints(x.purseTotal - x.purseSpent)} left)</option>)}
                </Select>
              </SelectWrap>
            </Field>
          ) : null}
          <Field name="c-price" label={`Price (${unit})`}>
            <Input id="f-c-price" inputMode="numeric" className="num" value={price} onChange={(e) => setPrice(e.target.value.replace(/[^\d]/g, ""))} />
          </Field>
        </div>
      ) : null}
    </ConfirmDialog>
  );
  return { open, dialog };
}
