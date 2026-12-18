import { clientIp } from "@/lib/auth/session";
import { recordLeave, recordVisit, visitorCounts } from "@/lib/public/visitors";
import { hashIp } from "@/lib/security/crypto";
import { rateLimit } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const ID = /^[a-f0-9-]{16,64}$/i;

/** Counts only: browsers that have ever visited, and tabs open right now. */
export async function GET() {
  try {
    return Response.json(await visitorCounts(), { headers: NO_STORE });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503, headers: NO_STORE });
  }
}

/**
 * Heartbeat from one tab: { id, tab } where id is the browser's random
 * localStorage id and tab is a random id held in that tab's memory.
 * { tab, leave: true } is sent when the tab closes.
 */
export async function POST(request: Request) {
  try {
    const text = await request.text();
    let body: Record<string, unknown> = {};
    try {
      const parsed: unknown = JSON.parse(text);
      if (parsed && typeof parsed === "object") body = parsed as Record<string, unknown>;
    } catch {
      /* not JSON */
    }
    const { id, tab, leave } = body;
    if (typeof tab !== "string" || !ID.test(tab)) return Response.json({ error: "bad id" }, { status: 400, headers: NO_STORE });
    if (leave === true) {
      await recordLeave(tab);
      return new Response(null, { status: 204, headers: NO_STORE });
    }
    if (typeof id !== "string" || !ID.test(id)) return Response.json({ error: "bad id" }, { status: 400, headers: NO_STORE });
    // Generous per address: a whole college on one Wi-Fi can be watching.
    if (await rateLimit(`visit:${hashIp(await clientIp())}`, 1200, 60)) await recordVisit(id, tab);
    return Response.json(await visitorCounts(), { headers: NO_STORE });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503, headers: NO_STORE });
  }
}
