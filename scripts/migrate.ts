/**
 * Applies SQL files in supabase/migrations in name order, once each.
 * Usage: npm run db:migrate   (reads DATABASE_URL from .env.local or the environment)
 */
import { readdirSync, readFileSync } from "node:fs";
import { supabaseOrigin } from "../src/lib/supabase-url";
import { join } from "node:path";
import postgres from "postgres";
import { loadEnv } from "./load-env";
import { ensureMediaBucket } from "../src/lib/supabase-admin";

loadEnv();

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL is not set. See .env.example.");
  const sql = postgres(url, { max: 1, prepare: false, onnotice: () => {} });
  try {
    await sql.unsafe("create schema if not exists app");
    await sql.unsafe(
      "create table if not exists app.schema_migrations (name text primary key, applied_at timestamptz not null default now())",
    );
    const dir = join(process.cwd(), "supabase", "migrations");
    const files = readdirSync(dir).filter((f) => f.endsWith(".sql")).sort();
    const done = new Set((await sql<{ name: string }[]>`select name from app.schema_migrations`).map((r) => r.name));
    for (const file of files) {
      if (done.has(file)) continue;
      const body = readFileSync(join(dir, file), "utf8");
      await sql.begin(async (tx) => {
        await tx.unsafe(body);
        await tx`insert into app.schema_migrations(name) values (${file})`;
      });
      console.log(`applied ${file}`);
    }
    console.log("migrations up to date");
    await setupMediaBucket();
  } finally {
    await sql.end();
  }
}

/** Creates the public "media" storage bucket for photos and logos, once. */
async function setupMediaBucket() {
  const base = supabaseOrigin(process.env.NEXT_PUBLIC_SUPABASE_URL);
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !key) {
    console.log("storage: Supabase keys not set, photos are saved on this computer (local development only)");
    return;
  }
  const problem = await ensureMediaBucket(base, key);
  if (problem) console.warn(`storage: ${problem} Photos will not upload until this is fixed; /api/health shows the same.`);
  else console.log("storage: media bucket ready");
}

main().catch((err) => {
  console.error(err instanceof Error ? err.message : err);
  process.exit(1);
});
