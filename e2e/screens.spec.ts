import { expect, test } from "@playwright/test";
import { clearLoginAttempts, connect, createRoom, dropRoom, type Sql } from "./support/db";

/**
 * The three share links on the admin overview (live room, projector, overlay)
 * and the public tabs: for a draft, a just-published empty auction, and as an
 * admin preview of a draft.
 */
let sql: Sql;
test.beforeAll(() => {
  sql = connect();
});
test.afterAll(async () => {
  await clearLoginAttempts(sql);
  await sql.end();
});

const screens = (slug: string) => [`/auctions/${slug}`, `/auctions/${slug}/screen`, `/auctions/${slug}/overlay`];
const tabs = (slug: string) => ["teams", "players", "results", "stats"].map((t) => `/auctions/${slug}/${t}`);

test("a draft auction shows 'not published yet' to visitors instead of a 404", async ({ page }) => {
  const room = await createRoom(sql);
  try {
    await sql`update app.auctions set status = 'draft' where id = ${room.auctionId}`;
    for (const path of [...screens(room.slug), ...tabs(room.slug)]) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(200);
      await expect(page.getByRole("heading", { name: "This auction is not published yet" }), path).toBeVisible();
    }
    const api = await page.request.get(`/api/auctions/${room.slug}/snapshot`);
    expect(api.status()).toBe(404);
  } finally {
    await dropRoom(sql, room.auctionId);
  }
});

test("a published auction with no teams or players yet opens on every screen", async ({ page }) => {
  const room = await createRoom(sql);
  try {
    await sql.begin(async (tx) => {
      await tx`update app.floor_state set current_auction_player_id = null, leading_team_id = null, last_result_team_id = null, rtm_team_id = null, phase = 'idle' where auction_id = ${room.auctionId}`;
      await tx`delete from app.bids where auction_id = ${room.auctionId}`;
      const ids = (await tx<{ id: string }[]>`delete from app.auction_players where auction_id = ${room.auctionId} returning player_id as id`).map((r) => r.id);
      await tx`delete from app.players where id = any(${ids}::uuid[])`;
      await tx`delete from app.teams where auction_id = ${room.auctionId}`;
      await tx`update app.auctions set status = 'scheduled' where id = ${room.auctionId}`;
    });
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    for (const path of [...screens(room.slug), ...tabs(room.slug)]) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(200);
      await expect(page.getByText("This page did not load")).toHaveCount(0);
      await expect(page.getByText("This page does not exist")).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  } finally {
    await dropRoom(sql, room.auctionId);
  }
});

test("the admin can preview a draft auction's screens and publish it in one tap for viewers", async ({ page }) => {
  const username = process.env.E2E_ADMIN_USERNAME;
  const password = process.env.E2E_ADMIN_PASSWORD;
  test.skip(!username || !password, "Set E2E_ADMIN_USERNAME and E2E_ADMIN_PASSWORD to run the admin tests.");
  const room = await createRoom(sql);
  try {
    await sql`update app.auctions set status = 'draft' where id = ${room.auctionId}`;
    await clearLoginAttempts(sql);
    await page.goto("/admin/login");
    await page.getByLabel("Username").fill(username!);
    await page.getByLabel("Password", { exact: true }).fill(password!);
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page).toHaveURL(/\/admin$/);
    for (const path of screens(room.slug)) {
      const res = await page.goto(path);
      expect(res?.status(), path).toBe(200);
      await expect(page.getByText(/Draft: only you \(the admin\) can see this page/), path).toBeVisible();
    }
    const api = await page.request.get(`/api/auctions/${room.slug}/snapshot`);
    expect(api.status()).toBe(200);

    // One tap on Publish now opens the screens for viewers.
    await page.getByRole("button", { name: "Publish now" }).click();
    // Once published the page reloads as a normal page, so the preview bar goes away.
    await expect(page.getByText(/Draft: only you \(the admin\) can see this page/)).toHaveCount(0, { timeout: 20_000 });
    const viewer = await page.context().browser()!.newPage();
    for (const path of screens(room.slug)) {
      const res = await viewer.goto(path);
      expect(res?.status(), path).toBe(200);
      await expect(viewer.getByRole("heading", { name: "This auction is not published yet" }), path).toHaveCount(0);
    }
    await viewer.close();
  } finally {
    await dropRoom(sql, room.auctionId);
  }
});
