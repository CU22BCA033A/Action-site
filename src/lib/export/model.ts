import "server-only";
import { getAuctionIdBySlug, listAuctionPlayers } from "@/lib/data/public";
import { getSnapshot } from "@/lib/live/engine";
import { hexOr } from "./images";

export type ExportPlayer = {
  auctionPlayerId: string;
  lotNo: number;
  fullName: string;
  photoPath: string | null;
  roleKey: string;
  role: string;
  subRole: string | null;
  category: string | null;
  status: string;
  price: number | null;
  teamId: string | null;
};
export type ExportTeam = {
  id: string;
  name: string;
  shortName: string;
  logoPath: string | null;
  c1: string;
  c2: string;
  purseTotal: number;
  spent: number;
  remaining: number;
  squad: ExportPlayer[];
};
export type ExportModel = {
  auctionName: string;
  sportName: string;
  unit: string;
  teams: ExportTeam[];
  sold: ExportPlayer[];
  totals: { spent: number; remaining: number; sold: number; unsold: number };
};

/** Public-safe data for the squad and results exports (CSV, PDF and the squad image). */
export async function getExportModel(slug: string): Promise<ExportModel | null> {
  const a = await getAuctionIdBySlug(slug);
  if (!a) return null;
  const s = await getSnapshot(a.id);
  if (!s) return null;
  const roles = s.auction.sportConfig.roles;
  const roleOrder = new Map(roles.map((r, i) => [r.key, i]));
  const all = await listAuctionPlayers(a.id);
  const toPlayer = (p: (typeof all)[number]): ExportPlayer => ({
    auctionPlayerId: p.auctionPlayerId, lotNo: p.lotNo, fullName: p.fullName, photoPath: p.photoPath, roleKey: p.roleKey,
    role: roles.find((r) => r.key === p.roleKey)?.label ?? p.roleKey, subRole: p.subRole, category: p.category,
    status: p.status, price: p.soldPrice, teamId: p.soldToTeamId,
  });
  const sold = all.filter((p) => p.status === "sold" || p.status === "retained").map(toPlayer);
  const teams = [...s.teams].sort((x, y) => x.name.localeCompare(y.name)).map((t) => ({
    id: t.id, name: t.name, shortName: t.shortName, logoPath: t.logoPath,
    c1: hexOr(t.primaryColor, "#6d6ff2"), c2: hexOr(t.secondaryColor, hexOr(t.primaryColor, "#8b5cf6")),
    purseTotal: t.purseTotal, spent: t.purseSpent, remaining: t.purseTotal - t.purseSpent,
    squad: sold.filter((p) => p.teamId === t.id).sort((x, y) => (roleOrder.get(x.roleKey) ?? 99) - (roleOrder.get(y.roleKey) ?? 99) || (y.price ?? 0) - (x.price ?? 0)),
  }));
  return {
    auctionName: s.auction.name,
    sportName: s.auction.sportName,
    unit: s.auction.pointsUnitLabel,
    teams,
    sold: [...sold].sort((x, y) => (y.price ?? 0) - (x.price ?? 0)),
    totals: { spent: s.totals.spent, remaining: s.totals.remaining, sold: s.counts.sold, unsold: s.counts.unsold },
  };
}

/** A safe file name from a slug and a label. */
export function fileName(slug: string, label: string, ext: string) {
  return `${slug}-${label}`.replace(/[^A-Za-z0-9-]+/g, "-").toLowerCase() + `.${ext}`;
}
