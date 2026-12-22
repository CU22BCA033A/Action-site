import { NextResponse } from "next/server";
import { z } from "zod";
import { getTeamSession } from "@/lib/auth/team";
import { runAndBroadcast } from "@/lib/live/engine";
import { rateLimit } from "@/lib/security/rate-limit";

const body = z.discriminatedUnion("action", [
  z.object({ action: z.literal("request"), auctionPlayerId: z.uuid() }),
  z.object({ action: z.literal("agree"), contractId: z.uuid() }),
]);
const noStore = { "Cache-Control": "no-store" };

/** A team owner asks to sign a player on contract, or agrees to another team's contract. The database decides. */
export async function POST(req: Request) {
  const session = await getTeamSession();
  if (!session) return NextResponse.json({ ok: false, code: "NOT_AUTHORISED", message: "Your session has ended. Join again with your access code." }, { status: 401, headers: noStore });
  const parsed = body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ ok: false, code: "INVALID", message: "Invalid request." }, { status: 400, headers: noStore });
  if (!(await rateLimit(`contract:${session.sessionId}`, 10, 60))) {
    return NextResponse.json({ ok: false, code: "RATE_LIMITED", message: "Too many requests. Wait a minute." }, { status: 429, headers: noStore });
  }
  const v = parsed.data;
  const res =
    v.action === "request"
      ? await runAndBroadcast(session.auctionId, "contract_request", [session.auctionId, v.auctionPlayerId, session.teamId, session.sessionId, session.actorId])
      : await runAndBroadcast(session.auctionId, "contract_agree", [session.auctionId, v.contractId, session.teamId, session.sessionId, session.actorId]);
  return NextResponse.json({ ok: res.ok, code: res.code, message: res.message }, { headers: noStore });
}
