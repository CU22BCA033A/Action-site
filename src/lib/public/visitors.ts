import "server-only";
import { createHmac } from "node:crypto";
import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";

export type VisitorCounts = { total: number; live: number };

/** Seconds a heartbeat keeps a browser counted as live. */
export const LIVE_WINDOW_SECONDS = 75;

/** Only the HMAC of the browser's random id is stored. */
export function hashVisitorId(id: string): string {
  return createHmac("sha256", getEnv().CODE_PEPPER).update(`visitor:${id}`).digest("hex");
}

export async function recordVisit(id: string): Promise<void> {
  await db()`
    insert into app.site_visitors(visitor_hash) values (${hashVisitorId(id)})
    on conflict (visitor_hash) do update set last_seen = now()`;
}

export async function visitorCounts(): Promise<VisitorCounts> {
  const rows = await db()<VisitorCounts[]>`
    select count(*)::int as total,
      count(*) filter (where last_seen > now() - make_interval(secs => ${LIVE_WINDOW_SECONDS}))::int as live
    from app.site_visitors`;
  return rows[0] ?? { total: 0, live: 0 };
}
