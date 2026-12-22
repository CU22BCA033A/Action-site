-- Contract signings.
--
-- A team owner asks to sign a player directly (from the player's profile).
-- The admin sees the request, sets the contract amount and opens it on the
-- floor. Every other team then taps "I agree". Once all of them have agreed,
-- the admin completes the signing and the player is sold to the requesting
-- team at the contract amount. The admin can decline or cancel at any time.
-- No bidding happens on a contract player.

create table if not exists app.contracts (
  id uuid primary key default gen_random_uuid(),
  auction_id uuid not null references app.auctions(id) on delete cascade,
  auction_player_id uuid not null references app.auction_players(id) on delete cascade,
  team_id uuid not null references app.teams(id) on delete cascade,
  status text not null default 'requested' check (status in ('requested','voting','completed','declined','cancelled')),
  amount int check (amount is null or amount >= 0),
  requested_at timestamptz not null default now(),
  opened_at timestamptz,
  decided_at timestamptz,
  decided_reason text
);
create index if not exists contracts_auction_idx on app.contracts(auction_id, status);
-- One open request per player, and at most one contract on the floor per auction.
create unique index if not exists contracts_open_player on app.contracts(auction_player_id) where status in ('requested','voting');
create unique index if not exists contracts_one_voting on app.contracts(auction_id) where status = 'voting';

create table if not exists app.contract_votes (
  contract_id uuid not null references app.contracts(id) on delete cascade,
  team_id uuid not null references app.teams(id) on delete cascade,
  agreed_at timestamptz not null default now(),
  primary key (contract_id, team_id)
);

alter table app.contracts enable row level security;
alter table app.contract_votes enable row level security;
revoke all on app.contracts, app.contract_votes from public, anon, authenticated;

create or replace function app._team_session_ok(p_team_id uuid, p_session_id uuid)
returns boolean language sql stable as $$
  select exists (
    select 1 from app.team_sessions s join app.team_access_codes c on c.id = s.access_code_id
    where s.id = p_session_id and s.team_id = p_team_id and s.revoked_at is null and s.expires_at > now() and c.active);
$$;

-- Teams that still have to agree to a contract (every active team except the requester).
create or replace function app._contract_pending(p_contract_id uuid)
returns int language sql stable as $$
  select count(*)::int from app.teams t join app.contracts k on k.auction_id = t.auction_id
  where k.id = p_contract_id and t.deleted_at is null and t.id <> k.team_id
    and not exists (select 1 from app.contract_votes v where v.contract_id = k.id and v.team_id = t.id);
$$;

-- The contract on the floor, for every viewer. Pending requests stay private to the admin.
create or replace function app.contract_json(p_auction_id uuid)
returns jsonb language sql stable as $$
  select jsonb_build_object(
    'id', k.id, 'auctionPlayerId', k.auction_player_id, 'teamId', k.team_id, 'amount', k.amount,
    'agreedTeamIds', coalesce((select jsonb_agg(v.team_id order by v.agreed_at) from app.contract_votes v where v.contract_id = k.id), '[]'::jsonb),
    'pending', app._contract_pending(k.id))
  from app.contracts k where k.auction_id = p_auction_id and k.status = 'voting' limit 1;
$$;

create or replace function app.contract_request(p_auction_id uuid, p_auction_player_id uuid, p_team_id uuid, p_session_id uuid, p_actor_id text)
returns jsonb language plpgsql as $$
declare a app.auctions%rowtype; ap app.auction_players%rowtype; k app.contracts%rowtype; v_id uuid;
begin
  if not app._team_session_ok(p_team_id, p_session_id) then
    return app._result(false, 'NOT_AUTHORISED', 'Your session has ended. Join again with your access code.', p_auction_id);
  end if;
  select * into a from app.auctions where id = p_auction_id and deleted_at is null;
  if not found or a.status in ('completed','archived') then
    return app._result(false, 'NOT_LIVE', 'This auction is not taking contract requests.', p_auction_id);
  end if;
  perform 1 from app.teams where id = p_team_id and auction_id = p_auction_id and deleted_at is null;
  if not found then
    return app._result(false, 'NOT_AUTHORISED', 'This team is not part of this auction.', p_auction_id);
  end if;
  select * into ap from app.auction_players where id = p_auction_player_id and auction_id = p_auction_id;
  if not found or ap.status not in ('pool','unsold') then
    return app._result(false, 'NOT_AVAILABLE', 'This player is not available for a contract.', p_auction_id);
  end if;
  select * into k from app.contracts where auction_player_id = ap.id and status in ('requested','voting');
  if found then
    if k.team_id = p_team_id then
      return app._result(true, 'DUPLICATE', 'Your request is already with the admin.', p_auction_id);
    end if;
    return app._result(false, 'TAKEN', 'Another team has already asked for this player.', p_auction_id);
  end if;
  insert into app.contracts(auction_id, auction_player_id, team_id) values (p_auction_id, ap.id, p_team_id) returning id into v_id;
  perform app._bump(p_auction_id);
  perform app._audit(p_auction_id, 'team', p_actor_id, 'contract.request', 'contract', v_id::text, null,
    jsonb_build_object('auction_player_id', ap.id, 'team_id', p_team_id));
  return app._result(true, 'OK', 'Request sent. The admin will set the amount and ask every team to agree.', p_auction_id);
end $$;

-- Admin: set the amount and put the contract player on the floor for every team to agree.
create or replace function app.contract_open(p_auction_id uuid, p_contract_id uuid, p_amount int, p_expected_version bigint, p_actor_id text)
returns jsonb language plpgsql as $$
declare f app.floor_state%rowtype; k app.contracts%rowtype; t app.teams%rowtype; ap app.auction_players%rowtype; e record; r jsonb;
begin
  if p_amount is null or p_amount < 0 then
    return app._result(false, 'INVALID', 'Enter a contract amount of zero or more.', p_auction_id);
  end if;
  f := app._lock_floor(p_auction_id);
  if f.version <> p_expected_version then
    return app._result(false, 'STALE', 'The floor changed. Reload and try again.', p_auction_id);
  end if;
  select * into k from app.contracts where id = p_contract_id and auction_id = p_auction_id for update;
  if not found or k.status <> 'requested' then
    return app._result(false, 'NOT_AVAILABLE', 'This request is no longer open.', p_auction_id);
  end if;
  perform 1 from app.contracts where auction_id = p_auction_id and status = 'voting';
  if found then
    return app._result(false, 'FLOOR_BUSY', 'Another contract is on the floor. Complete or cancel it first.', p_auction_id);
  end if;
  select * into t from app.teams where id = k.team_id and deleted_at is null;
  select * into ap from app.auction_players where id = k.auction_player_id;
  if t.id is null then
    return app._result(false, 'NOT_FOUND', 'The requesting team has been removed.', p_auction_id);
  end if;
  select * into e from app._eligibility(t.id, ap.player_id, p_amount);
  if e.code is not null then
    return app._result(false, e.code, t.name || ': ' || e.message, p_auction_id);
  end if;
  r := app._move_to_floor(p_auction_id, ap.id, f.version, p_actor_id);
  if not (r ->> 'ok')::boolean then
    return r;
  end if;
  update app.contracts set status = 'voting', amount = p_amount, opened_at = now() where id = k.id;
  perform app._bump(p_auction_id);
  perform app._audit(p_auction_id, 'admin', p_actor_id, 'contract.open', 'contract', k.id::text, null,
    jsonb_build_object('amount', p_amount, 'team_id', k.team_id));
  return app._result(true, 'OK', 'Contract is on the floor. Waiting for every team to agree.', p_auction_id);
end $$;

create or replace function app.contract_agree(p_auction_id uuid, p_contract_id uuid, p_team_id uuid, p_session_id uuid, p_actor_id text)
returns jsonb language plpgsql as $$
declare k app.contracts%rowtype;
begin
  if not app._team_session_ok(p_team_id, p_session_id) then
    return app._result(false, 'NOT_AUTHORISED', 'Your session has ended. Join again with your access code.', p_auction_id);
  end if;
  select * into k from app.contracts where id = p_contract_id and auction_id = p_auction_id for update;
  if not found or k.status <> 'voting' then
    return app._result(false, 'NOT_AVAILABLE', 'This contract is no longer open.', p_auction_id);
  end if;
  if k.team_id = p_team_id then
    return app._result(false, 'OWN_REQUEST', 'This is your own request.', p_auction_id);
  end if;
  insert into app.contract_votes(contract_id, team_id) values (k.id, p_team_id) on conflict do nothing;
  if not found then
    return app._result(true, 'DUPLICATE', 'You have already agreed.', p_auction_id);
  end if;
  perform app._bump(p_auction_id);
  perform app._audit(p_auction_id, 'team', p_actor_id, 'contract.agree', 'contract', k.id::text, null, jsonb_build_object('team_id', p_team_id));
  return app._result(true, 'OK', 'Thanks. Your agreement is recorded.', p_auction_id);
end $$;

-- Admin: once every team has agreed, sell the player to the requesting team at the contract amount.
create or replace function app.contract_complete(p_auction_id uuid, p_contract_id uuid, p_expected_version bigint, p_actor_id text)
returns jsonb language plpgsql as $$
declare f app.floor_state%rowtype; k app.contracts%rowtype; ap app.auction_players%rowtype; e record; v_left int; r jsonb;
begin
  f := app._lock_floor(p_auction_id);
  if f.version <> p_expected_version then
    return app._result(false, 'STALE', 'The floor changed. Reload and try again.', p_auction_id);
  end if;
  select * into k from app.contracts where id = p_contract_id and auction_id = p_auction_id for update;
  if not found or k.status <> 'voting' then
    return app._result(false, 'NOT_AVAILABLE', 'This contract is not on the floor.', p_auction_id);
  end if;
  v_left := app._contract_pending(k.id);
  if v_left > 0 then
    return app._result(false, 'WAITING', v_left || ' team' || case when v_left = 1 then ' has' else 's have' end || ' not agreed yet.', p_auction_id);
  end if;
  if f.current_auction_player_id is distinct from k.auction_player_id or f.phase <> 'idle' then
    return app._result(false, 'FLOOR_BUSY', 'The contract player is no longer waiting on the floor. Cancel the contract.', p_auction_id);
  end if;
  select * into ap from app.auction_players where id = k.auction_player_id;
  select * into e from app._eligibility(k.team_id, ap.player_id, k.amount);
  if e.code is not null then
    return app._result(false, e.code, e.message, p_auction_id);
  end if;
  update app.bids set voided = true, voided_at = clock_timestamp(), void_reason = 'contract'
    where auction_player_id = ap.id and not voided;
  r := app._sell(p_auction_id, k.team_id, k.amount, 'admin', p_actor_id, 'contract');
  if not (r ->> 'ok')::boolean then
    return r;
  end if;
  update app.contracts set status = 'completed', decided_at = now() where id = k.id;
  perform app._audit(p_auction_id, 'admin', p_actor_id, 'contract.complete', 'contract', k.id::text, null,
    jsonb_build_object('amount', k.amount, 'team_id', k.team_id));
  return app._result(true, 'SOLD', 'Contract signed. The player joins the team.', p_auction_id);
end $$;

-- Admin: decline a request, or cancel a contract on the floor (the player goes back to the pool).
create or replace function app.contract_cancel(p_auction_id uuid, p_contract_id uuid, p_actor_id text, p_reason text)
returns jsonb language plpgsql as $$
declare f app.floor_state%rowtype; k app.contracts%rowtype;
begin
  f := app._lock_floor(p_auction_id);
  select * into k from app.contracts where id = p_contract_id and auction_id = p_auction_id for update;
  if not found or k.status not in ('requested','voting') then
    return app._result(false, 'NOT_AVAILABLE', 'This request is no longer open.', p_auction_id);
  end if;
  update app.contracts set status = case when k.status = 'requested' then 'declined' else 'cancelled' end,
    decided_at = now(), decided_reason = nullif(trim(coalesce(p_reason, '')), '') where id = k.id;
  if k.status = 'voting' and f.current_auction_player_id = k.auction_player_id and f.phase = 'idle' then
    update app.auction_players set status = 'pool', version = version + 1 where id = k.auction_player_id and status = 'on_floor';
    update app.floor_state set current_auction_player_id = null, phase = 'idle', current_price = 0, leading_team_id = null,
      timer_ends_at = null, paused_remaining_ms = null, rtm_team_id = null, rtm_stage = null,
      last_result_team_id = null, last_result_price = null,
      version = version + 1, server_updated_at = clock_timestamp() where auction_id = p_auction_id;
  end if;
  perform app._bump(p_auction_id);
  perform app._audit(p_auction_id, 'admin', p_actor_id, case when k.status = 'requested' then 'contract.decline' else 'contract.cancel' end,
    'contract', k.id::text, null, null, p_reason);
  return app._result(true, 'OK', case when k.status = 'requested' then 'Request declined.' else 'Contract cancelled. The player is back in the pool.' end, p_auction_id);
end $$;

-- The floor move itself, shared by the console and contracts. While a
-- contract is on the floor no other player can be moved there and bidding
-- cannot start on the contract player.
alter function app.move_to_floor(uuid, uuid, bigint, text) rename to _move_to_floor;

create or replace function app.move_to_floor(p_auction_id uuid, p_auction_player_id uuid, p_expected_version bigint, p_actor_id text)
returns jsonb language plpgsql as $$
begin
  perform app._lock_floor(p_auction_id);
  perform 1 from app.contracts where auction_id = p_auction_id and status = 'voting';
  if found then
    return app._result(false, 'CONTRACT_OPEN', 'A contract is on the floor. Complete or cancel it first.', p_auction_id);
  end if;
  return app._move_to_floor(p_auction_id, p_auction_player_id, p_expected_version, p_actor_id);
end $$;

alter function app.start_bidding(uuid, bigint, text) rename to _start_bidding;

create or replace function app.start_bidding(p_auction_id uuid, p_expected_version bigint, p_actor_id text)
returns jsonb language plpgsql as $$
begin
  perform app._lock_floor(p_auction_id);
  perform 1 from app.contracts where auction_id = p_auction_id and status = 'voting';
  if found then
    return app._result(false, 'CONTRACT_OPEN', 'This player is on the floor for a contract. Complete or cancel it instead.', p_auction_id);
  end if;
  return app._start_bidding(p_auction_id, p_expected_version, p_actor_id);
end $$;

revoke execute on all functions in schema app from public, anon, authenticated;
