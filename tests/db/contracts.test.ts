import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { call, connect, floor, key, liveAuction, type Sql } from "../support/db";

const onFloor = async (auctionId: string) =>
  (await sql<{ id: string | null }[]>`select current_auction_player_id as id from app.floor_state where auction_id = ${auctionId}`)[0]!.id;

let sql: Sql;
beforeAll(() => {
  sql = connect(4);
});
afterAll(async () => {
  await sql.end();
});

async function session(teamId: string) {
  const code = await sql<{ id: string }[]>`insert into app.team_access_codes(team_id, code_hash) values (${teamId}, ${key()}) returning id`;
  const s = await sql<{ id: string }[]>`insert into app.team_sessions(team_id, access_code_id, expires_at) values (${teamId}, ${code[0]!.id}, now() + interval '1 hour') returning id`;
  return s[0]!.id;
}

describe("contract signings", () => {
  it("request, open on the floor, every other team agrees, then the admin signs at the contract amount", async () => {
    const { auctionId, teams, players } = await liveAuction(sql, { teams: 3 });
    const [req, t2, t3] = teams.map((t) => t.id) as [string, string, string];
    const ap = players[0]!.id;
    const s1 = await session(req);
    const s2 = await session(t2);
    const s3 = await session(t3);

    // Only a live session of that team can ask, and only once per player.
    expect((await call(sql, "contract_request", [auctionId, ap, req, s2, "t"])).code).toBe("NOT_AUTHORISED");
    expect((await call(sql, "contract_request", [auctionId, ap, req, s1, "t"])).ok).toBe(true);
    expect((await call(sql, "contract_request", [auctionId, ap, req, s1, "t"])).code).toBe("DUPLICATE");
    expect((await call(sql, "contract_request", [auctionId, ap, t2, s2, "t"])).code).toBe("TAKEN");
    const k = (await sql<{ id: string }[]>`select id from app.contracts where auction_player_id = ${ap}`)[0]!.id;

    let f = await floor(sql, auctionId);
    expect((await call(sql, "contract_open", [auctionId, k, 999999, f.version, "admin"])).code).toBe("INSUFFICIENT_PURSE");
    expect((await call(sql, "contract_open", [auctionId, k, 75, f.version, "admin"])).ok).toBe(true);
    f = await floor(sql, auctionId);
    expect(await onFloor(auctionId)).toBe(ap);
    expect(f.phase).toBe("idle");
    // The floor is held for the contract: no bidding, no other player.
    expect((await call(sql, "start_bidding", [auctionId, f.version, "admin"])).code).toBe("CONTRACT_OPEN");
    expect((await call(sql, "move_to_floor", [auctionId, players[1]!.id, f.version, "admin"])).code).toBe("CONTRACT_OPEN");

    expect((await call(sql, "contract_agree", [auctionId, k, req, s1, "t"])).code).toBe("OWN_REQUEST");
    expect((await call(sql, "contract_agree", [auctionId, k, t2, s2, "t"])).ok).toBe(true);
    expect((await call(sql, "contract_agree", [auctionId, k, t2, s2, "t"])).code).toBe("DUPLICATE");
    f = await floor(sql, auctionId);
    expect((await call(sql, "contract_complete", [auctionId, k, f.version, "admin"])).code).toBe("WAITING");
    const pub = (await sql<{ c: { pending: number; agreedTeamIds: string[] } }[]>`select app.contract_json(${auctionId}) c`)[0]!.c;
    expect(pub.pending).toBe(1);
    expect(pub.agreedTeamIds).toEqual([t2]);

    expect((await call(sql, "contract_agree", [auctionId, k, t3, s3, "t"])).ok).toBe(true);
    f = await floor(sql, auctionId);
    expect((await call(sql, "contract_complete", [auctionId, k, f.version, "admin"])).ok).toBe(true);
    const row = (await sql`select status, sold_to_team_id, sold_price from app.auction_players where id = ${ap}`)[0]!;
    expect(row).toMatchObject({ status: "sold", sold_to_team_id: req, sold_price: 75 });
    expect((await sql`select purse_spent from app.teams where id = ${req}`)[0]!.purse_spent).toBe(75);
    expect((await sql`select status from app.contracts where id = ${k}`)[0]!.status).toBe("completed");
    expect((await sql`select app.contract_json(${auctionId}) c`)[0]!.c).toBeNull();
  });

  it("cancelling a contract on the floor puts the player back in the pool and frees the floor", async () => {
    const { auctionId, teams, players } = await liveAuction(sql, { teams: 2 });
    const ap = players[0]!.id;
    const s1 = await session(teams[0]!.id);
    await call(sql, "contract_request", [auctionId, ap, teams[0]!.id, s1, "t"]);
    const k = (await sql<{ id: string }[]>`select id from app.contracts where auction_player_id = ${ap}`)[0]!.id;
    let f = await floor(sql, auctionId);
    await call(sql, "contract_open", [auctionId, k, 30, f.version, "admin"]);
    expect((await call(sql, "contract_cancel", [auctionId, k, "admin", "changed mind"])).ok).toBe(true);
    f = await floor(sql, auctionId);
    expect(await onFloor(auctionId)).toBeNull();
    expect((await sql`select status from app.auction_players where id = ${ap}`)[0]!.status).toBe("pool");
    expect((await call(sql, "move_to_floor", [auctionId, ap, f.version, "admin"])).ok).toBe(true);
  });
});
