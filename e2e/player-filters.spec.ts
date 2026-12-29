import { expect, test } from "@playwright/test";
import { call, connect, createRoom, dropRoom, floorVersion, openPlayer, type Sql } from "./support/db";

let sql: Sql;
let room: Awaited<ReturnType<typeof createRoom>>;

test.beforeAll(async () => {
  sql = connect();
  room = await createRoom(sql);
  // One sold, one unsold, the rest still in the pool.
  await openPlayer(sql, room.auctionId, room.players[0]!.id);
  await call(sql, "place_bid", [room.auctionId, room.teams[0]!.id, await floorVersion(sql, room.auctionId), `k-${Date.now()}`, "admin_on_behalf", "e2e"]);
  await call(sql, "mark_sold", [room.auctionId, await floorVersion(sql, room.auctionId), "e2e"]);
  await openPlayer(sql, room.auctionId, room.players[1]!.id);
  await call(sql, "mark_unsold", [room.auctionId, await floorVersion(sql, room.auctionId), "e2e"]);
});
test.afterAll(async () => {
  await dropRoom(sql, room.auctionId);
  await sql.end();
});

test("the player list filters to sold players and to unsold players", async ({ page }) => {
  await page.goto(`/auctions/${room.slug}/players`);
  const filters = page.getByRole("group", { name: "Show players" });
  const all = filters.getByRole("button", { name: /All players/ });
  await expect(all).toHaveAttribute("aria-pressed", "true");
  const total = room.players.length;
  await expect(page.getByText(`Showing ${total}`, { exact: false })).toBeVisible();

  await filters.getByRole("button", { name: /Sold players/ }).click();
  await expect(filters.getByRole("button", { name: /Sold players/ })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("Showing 1", { exact: false })).toBeVisible();

  await filters.getByRole("button", { name: /Unsold players/ }).click();
  await expect(page.getByText("Showing 1", { exact: false })).toBeVisible();

  await all.click();
  await expect(page.getByText(`Showing ${total}`, { exact: false })).toBeVisible();
});
