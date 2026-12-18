import { clientIp } from "@/lib/auth/session";
import { recordVisit, visitorCounts } from "@/lib/public/visitors";
import { hashIp } from "@/lib/security/crypto";
import { rateLimit } from "@/lib/security/rate-limit";

export const dynamic = "force-dynamic";

const NO_STORE = { "Cache-Control": "no-store" };
const ID = /^[a-f0-9-]{16,64}$/i;

/** Counts only: total browsers ever seen and browsers here right now. */
export async function GET() {
  try {
    return Response.json(await visitorCounts(), { headers: NO_STORE });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503, headers: NO_STORE });
  }
}

/** Heartbeat from a browser: { id } where id is its random localStorage id. */
export async function POST(request: Request) {
  try {
    const body: unknown = await request.json().catch(() => null);
    const id = body && typeof body === "object" && "id" in body ? (body as { id: unknown }).id : null;
    if (typeof id !== "string" || !ID.test(id)) return Response.json({ error: "bad id" }, { status: 400, headers: NO_STORE });
    if (await rateLimit(`visit:${hashIp(await clientIp())}`, 30, 60)) await recordVisit(id);
    return Response.json(await visitorCounts(), { headers: NO_STORE });
  } catch {
    return Response.json({ error: "unavailable" }, { status: 503, headers: NO_STORE });
  }
}
