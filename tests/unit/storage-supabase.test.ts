import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { checkMediaBucket, serviceHeaders } from "@/lib/supabase-admin";

/** A pretend Supabase storage API, recording what the site sends it. */
function fakeStorage(opts: { bucket: boolean; refuse?: boolean }) {
  const state = { bucket: opts.bucket, calls: [] as { method: string; path: string; headers: Record<string, string> }[] };
  const fetchMock = vi.fn(async (input: string | URL, init: RequestInit = {}) => {
    const url = new URL(String(input));
    const headers = Object.fromEntries(Object.entries((init.headers ?? {}) as Record<string, string>).map(([k, v]) => [k.toLowerCase(), v]));
    const method = init.method ?? "GET";
    state.calls.push({ method, path: url.pathname, headers });
    if (opts.refuse) return new Response('{"message":"Invalid JWT"}', { status: 403 });
    if (url.pathname === "/storage/v1/bucket" && method === "POST") {
      state.bucket = true;
      return Response.json({ name: "media" });
    }
    if (url.pathname === "/storage/v1/bucket/media") return state.bucket ? Response.json({ id: "media" }) : new Response('{"message":"Bucket not found"}', { status: 404 });
    if (url.pathname.startsWith("/storage/v1/object/media/")) return state.bucket ? Response.json({ Key: "ok" }) : new Response('{"message":"Bucket not found"}', { status: 404 });
    return new Response("not found", { status: 404 });
  });
  return { state, fetchMock };
}

describe("Supabase service key headers", () => {
  it("sends a classic JWT service key as Bearer and apikey", () => {
    expect(serviceHeaders("eyJhbGciOi.x.y")).toEqual({ apikey: "eyJhbGciOi.x.y", Authorization: "Bearer eyJhbGciOi.x.y" });
  });
  it("sends a new sb_secret key only as apikey", () => {
    expect(serviceHeaders(" sb_secret_abc ")).toEqual({ apikey: "sb_secret_abc" });
  });
});

describe("photo storage on Supabase", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "sb_secret_test");
    vi.stubEnv("ADMIN_USERNAME", "admin");
    // A dummy value in the right shape (assembled so no hash-like text sits in the code).
    vi.stubEnv("ADMIN_PASSWORD_HASH", ["", "argon2id", "v=19", "m=19456,t=2,p=1", "dummy", "dummy"].join("$"));
    vi.stubEnv("SESSION_SECRET", "x".repeat(40));
    vi.stubEnv("CODE_PEPPER", "y".repeat(40));
    vi.stubEnv("DATABASE_URL", "postgres://u:p@127.0.0.1:5432/db");
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it("creates a missing media bucket and then saves the photo", async () => {
    const { state, fetchMock } = fakeStorage({ bucket: false });
    vi.stubGlobal("fetch", fetchMock);
    const { storeImage } = await import("@/lib/storage");
    const jpg = await sharp({ create: { width: 300, height: 300, channels: 3, background: "#284" } }).jpeg().toBuffer();
    const key = await storeImage(new File([new Uint8Array(jpg)], "p.jpg", { type: "image/jpeg" }), "player");
    expect(key).toMatch(/^players\/[a-f0-9]{24}\.webp$/);
    expect(state.calls.map((c) => `${c.method} ${c.path.replace(/[a-f0-9]{24}/, "ID")}`)).toEqual([
      "POST /storage/v1/object/media/players/ID.webp",
      "POST /storage/v1/bucket",
      "POST /storage/v1/object/media/players/ID.webp",
    ]);
    // A new-style secret key is never sent as a Bearer token.
    expect(state.calls.every((c) => c.headers.apikey === "sb_secret_test" && !("authorization" in c.headers))).toBe(true);
  });

  it("reports storage trouble as a retryable error, not as a bad photo", async () => {
    const { fetchMock } = fakeStorage({ bucket: true, refuse: true });
    vi.stubGlobal("fetch", fetchMock);
    vi.spyOn(console, "error").mockImplementation(() => {});
    const { storeImage, StorageError } = await import("@/lib/storage");
    const jpg = await sharp({ create: { width: 300, height: 300, channels: 3, background: "#284" } }).jpeg().toBuffer();
    await expect(storeImage(new File([new Uint8Array(jpg)], "p.jpg", { type: "image/jpeg" }), "player")).rejects.toBeInstanceOf(StorageError);
  });

  it("health check: reports a refused key and creates a missing bucket", async () => {
    vi.stubGlobal("fetch", fakeStorage({ bucket: true, refuse: true }).fetchMock);
    expect((await checkMediaBucket("https://example.supabase.co", "sb_secret_test")).ok).toBe(false);
    const missing = fakeStorage({ bucket: false });
    vi.stubGlobal("fetch", missing.fetchMock);
    expect(await checkMediaBucket("https://example.supabase.co", "sb_secret_test")).toEqual({ ok: true, detail: "Photo storage was missing and has been created." });
    expect(missing.state.bucket).toBe(true);
  });
});
