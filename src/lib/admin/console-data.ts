import "server-only";
import { db } from "@/lib/db";
import { getSnapshot } from "@/lib/live/engine";
import type { Snapshot } from "@/lib/live/types";

export type PoolEntry = {
  auctionPlayerId: string;
  lotNo: number;
  fullName: string;
  photoPath: string | null;
  roleKey: string;
  subRole: string | null;
  category: string | null;
  nationalityGroup: "domestic" | "overseas";
  playerType: string | null;
  capped: boolean | null;
  setName: string;
  setOrder: number;
  basePrice: number;
  status: "pool" | "unsold";
  previousTeamId: string | null;
  consentMissing: boolean;
};

export type ContractRequest = { id: string; auctionPlayerId: string; playerName: string; photoPath: string | null; roleKey: string; basePrice: number; teamId: string; requestedAt: string };

export type ConsoleSnapshot = Snapshot & {
  pool: PoolEntry[];
  presence: Record<string, number>;
  /** Contract requests from team owners, waiting for the admin. */
  contractRequests: ContractRequest[];
};

/** Everything the admin console shows, in one request. Admin only. */
export async function getConsoleSnapshot(auctionId: string): Promise<ConsoleSnapshot | null> {
  const snapshot = await getSnapshot(auctionId);
  if (!snapshot) return null;
  const sql = db();
  const [pool, presence, requests] = await Promise.all([
    sql<PoolEntry[]>`
      select ap.id as "auctionPlayerId", ap.lot_no as "lotNo", p.full_name as "fullName", p.photo_path as "photoPath", p.role_key as "roleKey",
        p.sub_role as "subRole", p.category, p.nationality_group as "nationalityGroup", p.player_type as "playerType", p.capped, ap.set_name as "setName", ap.set_order as "setOrder",
        ap.base_price as "basePrice", ap.status, ap.previous_team_id as "previousTeamId",
        not app.player_is_public(p.date_of_birth, p.guardian_consent) as "consentMissing"
      from app.auction_players ap join app.players p on p.id = ap.player_id
      where ap.auction_id = ${auctionId} and ap.status in ('pool','unsold') and p.deleted_at is null
      order by ap.set_order, ap.queue_position, p.full_name`,
    sql<{ teamId: string; n: number }[]>`
      select s.team_id as "teamId", count(*)::int as n from app.team_sessions s join app.teams t on t.id = s.team_id
      where t.auction_id = ${auctionId} and s.revoked_at is null and s.expires_at > now() and s.last_seen_at > now() - interval '90 seconds'
      group by s.team_id`,
    sql<ContractRequest[]>`
      select k.id, k.auction_player_id as "auctionPlayerId", p.full_name as "playerName", p.photo_path as "photoPath", p.role_key as "roleKey",
        ap.base_price as "basePrice", k.team_id as "teamId", k.requested_at as "requestedAt"
      from app.contracts k join app.auction_players ap on ap.id = k.auction_player_id join app.players p on p.id = ap.player_id
      where k.auction_id = ${auctionId} and k.status = 'requested' order by k.requested_at`,
  ]);
  return {
    ...snapshot,
    pool,
    presence: Object.fromEntries(presence.map((p) => [p.teamId, p.n])),
    contractRequests: requests.map((r) => ({ ...r, requestedAt: new Date(r.requestedAt).toISOString() })),
  };
}
