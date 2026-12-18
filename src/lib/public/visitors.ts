import "server-only";
import { createHmac } from "node:crypto";
import { db } from "@/lib/db";
import { getEnv } from "@/lib/env";

export type VisitorCounts = { total: number; live: number };

/** Seconds a heartbeat keeps a tab counted as live (background tabs beat about once a minute). */
export const LIVE_WINDOW_SECONDS = 90;

/** Only HMACs of the random ids are stored. */
function hashId(kind: "visitor" | "tab", id: string): string {
  return createHmac("sha256", getEnv().CODE_PEPPER).update(`${kind}:${id}`).digest("hex");
}

/** A heartbeat: the browser counts once towards the total, the tab counts towards live. */
export async function recordVisit(browserId: string, tabId: string): Promise<void> {
  const sql = db();
  await sql`
    insert into app.site_visitors(visitor_hash) values (${hashId("visitor", browserId)})
    on conflict (visitor_hash) do update set last_seen = now()`;
  await sql`
    insert into app.site_presence(tab_hash) values (${hashId("tab", tabId)})
    on conflict (tab_hash) do update set last_seen = now()`;
  if (Math.random() < 0.01) await sql`delete from app.site_presence where last_seen < now() - interval '1 day'`;
}

/** A tab was closed: stop counting it at once. */
export async function recordLeave(tabId: string): Promise<void> {
  await db()`delete from app.site_presence where tab_hash = ${hashId("tab", tabId)}`;
}

export async function visitorCounts(): Promise<VisitorCounts> {
  const rows = await db()<VisitorCounts[]>`
    select (select count(*)::int from app.site_visitors) as total,
      (select count(*)::int from app.site_presence where last_seen > now() - make_interval(secs => ${LIVE_WINDOW_SECONDS})) as live`;
  return rows[0] ?? { total: 0, live: 0 };
}
