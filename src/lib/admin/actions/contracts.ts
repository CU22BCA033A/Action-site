"use server";

import { z } from "zod";
import { requireAdmin } from "@/lib/auth/admin";
import { runAndBroadcast } from "@/lib/live/engine";
import type { EngineResult } from "@/lib/live/types";

const uuid = z.uuid();
const schema = z.discriminatedUnion("action", [
  z.object({ action: z.literal("open"), auctionId: uuid, contractId: uuid, amount: z.number().int().min(0), expectedVersion: z.number().int().min(0) }),
  z.object({ action: z.literal("complete"), auctionId: uuid, contractId: uuid, expectedVersion: z.number().int().min(0) }),
  z.object({ action: z.literal("cancel"), auctionId: uuid, contractId: uuid, reason: z.string().trim().max(300).optional() }),
]);
export type ContractInput = z.input<typeof schema>;

/** Admin side of contract signings. Every step runs in the database engine. */
export async function contractAction(input: ContractInput): Promise<EngineResult> {
  const admin = await requireAdmin();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, code: "INVALID", message: "Enter a whole-number amount.", floor: null };
  const v = parsed.data;
  if (v.action === "open") return runAndBroadcast(v.auctionId, "contract_open", [v.auctionId, v.contractId, v.amount, v.expectedVersion, admin.actorId]);
  if (v.action === "complete") return runAndBroadcast(v.auctionId, "contract_complete", [v.auctionId, v.contractId, v.expectedVersion, admin.actorId]);
  return runAndBroadcast(v.auctionId, "contract_cancel", [v.auctionId, v.contractId, admin.actorId, v.reason ?? null]);
}
