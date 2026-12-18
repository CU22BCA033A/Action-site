-- The bid timer no longer closes bidding. When it reaches zero the owners
-- can keep bidding (each bid still restarts the countdown), and the admin
-- decides when to call Sold or Unsold. The floor also records when bidding
-- opened for the current player, so every screen can show how long that
-- player has been under the hammer.

alter table app.floor_state add column if not exists lot_started_at timestamptz;

-- Set when bidding opens for a player (idle -> live), cleared when another
-- player comes to the floor. A trigger keeps every engine function that
-- moves the floor in step without copying each one here.
create or replace function app._floor_lot_clock() returns trigger language plpgsql as $$
begin
  if new.current_auction_player_id is distinct from old.current_auction_player_id then
    new.lot_started_at := null;
  end if;
  if new.phase = 'live' and old.phase = 'idle' and new.lot_started_at is null then
    new.lot_started_at := clock_timestamp();
  end if;
  return new;
end $$;

drop trigger if exists floor_lot_clock on app.floor_state;
create trigger floor_lot_clock before update on app.floor_state
  for each row execute function app._floor_lot_clock();

-- Players already being bid on when this ships start counting from now.
update app.floor_state set lot_started_at = clock_timestamp() where phase = 'live' and lot_started_at is null;

create or replace function app.floor_json(p_auction_id uuid) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'auctionId', f.auction_id,
    'currentAuctionPlayerId', f.current_auction_player_id,
    'phase', f.phase,
    'currentPrice', f.current_price,
    'leadingTeamId', f.leading_team_id,
    'version', f.version,
    'timerEndsAt', f.timer_ends_at,
    'lotStartedAt', f.lot_started_at,
    'pausedRemainingMs', f.paused_remaining_ms,
    'rtmTeamId', f.rtm_team_id,
    'rtmStage', f.rtm_stage,
    'lastResultTeamId', f.last_result_team_id,
    'lastResultPrice', f.last_result_price,
    'nextBidAmount', app.next_bid_amount(f.auction_id),
    'auctionStatus', a.status,
    'eventSeq', a.event_seq,
    'settingsVersion', a.settings_version,
    'rulesChangedAt', a.rules_changed_at,
    'serverTime', clock_timestamp()
  )
  from app.floor_state f join app.auctions a on a.id = f.auction_id
  where f.auction_id = p_auction_id;
$$;

-- place_bid without the "time is up" refusal.
create or replace function app.place_bid(
  p_auction_id uuid, p_team_id uuid, p_expected_version bigint, p_idempotency_key text,
  p_source text, p_actor_id text, p_session_id uuid default null
) returns jsonb language plpgsql as $$
declare
  f app.floor_state%rowtype; a app.auctions%rowtype; t app.teams%rowtype;
  ap app.auction_players%rowtype; v_dup app.bids%rowtype;
  v_amount int; v_inc int; e record; v_new_end timestamptz; v_ext int; v_now timestamptz := clock_timestamp();
begin
  if p_source not in ('manager','admin_on_behalf') then
    raise exception 'invalid bid source';
  end if;

  select * into f from app.floor_state where auction_id = p_auction_id for update;
  if not found then
    return jsonb_build_object('ok', false, 'code', 'NOT_LIVE', 'message', 'This auction is not running.');
  end if;

  select * into v_dup from app.bids where idempotency_key = p_idempotency_key;
  if found then
    if v_dup.team_id = p_team_id and v_dup.auction_id = p_auction_id then
      return app._result(true, 'DUPLICATE', 'This bid was already placed.', p_auction_id, jsonb_build_object('amount', v_dup.amount));
    end if;
    return app._result(false, 'STALE', 'Please try again.', p_auction_id);
  end if;

  select * into t from app.teams where id = p_team_id and auction_id = p_auction_id and deleted_at is null;
  if not found then
    return app._result(false, 'NOT_AUTHORISED', 'This team is not part of this auction.', p_auction_id);
  end if;

  if p_source = 'manager' then
    perform 1 from app.team_sessions s join app.team_access_codes c on c.id = s.access_code_id
      where s.id = p_session_id and s.team_id = p_team_id and s.revoked_at is null
        and s.expires_at > v_now and c.active;
    if not found then
      return app._result(false, 'NOT_AUTHORISED', 'Your session has ended. Join again with your access code.', p_auction_id);
    end if;
  end if;

  select * into a from app.auctions where id = p_auction_id;
  if a.status <> 'live' or f.phase <> 'live' or f.current_auction_player_id is null then
    return app._result(false, 'NOT_LIVE', 'Bidding is not open right now.', p_auction_id);
  end if;
  if f.version <> p_expected_version then
    return app._result(false, 'STALE', 'Another bid came in first. The price has been updated.', p_auction_id);
  end if;
  if f.leading_team_id = p_team_id then
    return app._result(false, 'ALREADY_LEADING', 'You are the leading bidder.', p_auction_id);
  end if;

  select * into ap from app.auction_players where id = f.current_auction_player_id;
  if f.leading_team_id is null then
    v_amount := ap.base_price;
  else
    v_inc := app.increment_for(p_auction_id, f.current_price);
    if v_inc is null then
      return app._result(false, 'NOT_LIVE', 'No bid increment is set for this price. Ask the admin to fix the bid slabs.', p_auction_id);
    end if;
    v_amount := f.current_price + v_inc;
  end if;

  select * into e from app._eligibility(p_team_id, ap.player_id, v_amount);
  if e.code is not null then
    return app._result(false, e.code, e.message, p_auction_id, jsonb_build_object('amount', v_amount));
  end if;

  insert into app.bids(auction_id, auction_player_id, team_id, amount, placed_by_profile_id, source, idempotency_key)
  values (p_auction_id, ap.id, p_team_id, v_amount, coalesce(p_actor_id, ''), p_source, p_idempotency_key);

  v_new_end := f.timer_ends_at;
  if a.bid_timer_seconds is not null then
    v_ext := coalesce(a.timer_extension_seconds, a.bid_timer_seconds);
    v_new_end := greatest(coalesce(f.timer_ends_at, v_now), v_now + make_interval(secs => v_ext));
  end if;

  update app.floor_state set current_price = v_amount, leading_team_id = p_team_id,
    version = version + 1, timer_ends_at = v_new_end, server_updated_at = v_now
    where auction_id = p_auction_id;
  perform app._bump(p_auction_id);
  perform app._audit(p_auction_id, case when p_source = 'manager' then 'team' else 'admin' end, p_actor_id,
    case when p_source = 'manager' then 'bid.placed' else 'bid.placed_on_behalf' end,
    'auction_player', ap.id::text,
    jsonb_build_object('price', f.current_price, 'leading_team_id', f.leading_team_id),
    jsonb_build_object('price', v_amount, 'leading_team_id', p_team_id));

  return app._result(true, 'OK', 'Bid placed.', p_auction_id, jsonb_build_object('amount', v_amount));
end $$;
