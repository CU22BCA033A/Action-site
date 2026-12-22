import { expect, test, type Browser, type Page } from "@playwright/test";
import { addCode, call, clearLoginAttempts, connect, createRoom, dropRoom, floorVersion, type Sql } from "./support/db";

let sql: Sql;
let room: Awaited<ReturnType<typeof createRoom>>;
let codes: string[];

test.beforeAll(async () => {
  sql = connect();
  room = await createRoom(sql);
  codes = [room.code];
  for (const t of room.teams.slice(1)) codes.push(await addCode(sql, t.id));
});
test.afterAll(async () => {
  await dropRoom(sql, room.auctionId);
  await sql`update app.team_sessions set revoked_at = now() where team_id in ${sql(room.teams.map((t) => t.id))} and revoked_at is null`;
  await sql.end();
});

async function join(browser: Browser, code: string): Promise<Page> {
  const ctx = await browser.newContext();
  const page = await ctx.newPage();
  await page.goto("/join");
  await page.getByLabel("Team access code").fill(code);
  await page.getByRole("button", { name: /open my team console/i }).click();
  await expect(page).toHaveURL(/\/manager$/);
  return page;
}

test("an owner requests a contract, the admin opens it, every other team agrees, and the signing sells the player", async ({ browser, page }) => {
  test.setTimeout(120_000);
  const target = room.players[2]!;
  const playerId = (await sql<{ id: string }[]>`select player_id as id from app.auction_players where id = ${target.id}`)[0]!.id;
  const [requester, ...others] = room.teams;

  // 1. The owner opens the player's profile and asks for a contract.
  const owner = await join(browser, codes[0]!);
  await owner.goto(`/players/${playerId}`);
  await owner.getByRole("button", { name: "Request contract" }).click();
  await expect(owner.getByText(/Request sent/)).toBeVisible();
  await expect(owner.getByRole("button", { name: "Contract requested" })).toBeDisabled();

  // 2. The admin sets the amount and puts the contract on the floor.
  const amount = 55;
  const username = process.env.E2E_ADMIN_USERNAME;
  const password = process.env.E2E_ADMIN_PASSWORD;
  let admin: Page | null = null;
  if (username && password) {
    await clearLoginAttempts(sql);
    admin = await (await browser.newContext()).newPage();
    await admin.goto("/admin/login");
    await admin.getByLabel("Username").fill(username);
    await admin.getByLabel("Password", { exact: true }).fill(password);
    await admin.getByRole("button", { name: "Sign in" }).click();
    await expect(admin).toHaveURL(/\/admin$/);
    await admin.goto(`/admin/auctions/${room.auctionId}/console`);
    await expect(admin.getByRole("link", { name: /Console.*1 contract request/ })).toBeVisible();
    const field = admin.getByLabel(`Contract amount for ${target.fullName}`);
    await field.fill(String(amount));
    await admin.getByRole("button", { name: "Put on floor for agreement" }).click();
    await expect(admin.getByText(/Waiting for every team to agree/)).toBeVisible();
  } else {
    const k = (await sql<{ id: string }[]>`select id from app.contracts where auction_player_id = ${target.id}`)[0]!.id;
    expect((await call(sql, "contract_open", [room.auctionId, k, amount, await floorVersion(sql, room.auctionId), "e2e"])).ok).toBe(true);
  }

  // 3. Spectators see the contract on the floor.
  await page.goto(`/auctions/${room.slug}`);
  // Spectators: just the player and the contracting team, in place of the current bid.
  await expect(page.getByRole("heading", { name: target.fullName })).toBeVisible();
  await expect(page.getByText("Contracting team").first()).toBeVisible();
  await expect(page.getByText(requester!.name).first()).toBeVisible();
  await expect(page.getByText(/teams have agreed/)).toHaveCount(0);

  // 4. The requester waits; every other owner taps "I agree".
  await owner.goto("/manager");
  // No bidding on a contract player: the bid button becomes the contract button.
  await expect(owner.getByRole("button", { name: /Place bid/ })).toHaveCount(0);
  await expect(owner.getByRole("button", { name: "Your contract request" }).first()).toBeDisabled();
  for (let i = 0; i < others.length; i++) {
    const o = await join(browser, codes[i + 1]!);
    await expect(o.getByRole("button", { name: /Place bid/ })).toHaveCount(0);
    await o.getByRole("button", { name: "I agree" }).first().click();
    await expect(o.getByRole("button", { name: "You have agreed." }).first()).toBeDisabled();
  }
  await expect(owner.getByText("Every team has agreed.", { exact: false }).first()).toBeVisible();

  // 5. The admin completes the signing: the player is sold at the contract amount.
  if (admin) {
    await admin.getByRole("button", { name: "Complete signing" }).click();
  } else {
    const k = (await sql<{ id: string }[]>`select id from app.contracts where auction_player_id = ${target.id}`)[0]!.id;
    expect((await call(sql, "contract_complete", [room.auctionId, k, await floorVersion(sql, room.auctionId), "e2e"])).ok).toBe(true);
  }
  await expect
    .poll(async () => (await sql<{ status: string; team: string; price: number }[]>`select status, sold_to_team_id as team, sold_price as price from app.auction_players where id = ${target.id}`)[0])
    .toEqual({ status: "sold", team: requester!.id, price: amount });
  await expect(page.getByText(new RegExp(`${target.fullName} sold to ${requester!.name} for ${amount}`)).first()).toBeVisible();
});

test("a download button shows it is working and saves the file once", async ({ page }) => {
  await page.goto(`/auctions/${room.slug}/results`);
  const link = page.getByRole("link", { name: "Download PDF" });
  const download = page.waitForEvent("download");
  await link.click();
  await expect(page.getByRole("status").filter({ hasText: /Downloading|Download ready/ })).toBeVisible();
  await link.click(); // a second click while busy is ignored
  const d = await download;
  expect(d.suggestedFilename()).toMatch(/results\.pdf$/);
  await expect(page.getByText("Download ready. Check your downloads.")).toBeVisible();
});
