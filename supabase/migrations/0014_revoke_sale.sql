-- 0014: Revoking a sale cancels its bids.
--
-- The admin can revoke a sale from the player list (correct_sale with
-- action 'return'): the team gets the points back, the player goes back to
-- the pool to be auctioned again, and the old sale's bids are voided so the
-- new auction starts with a clean bid history. Price and team corrections
-- are unchanged from 0002.

create or replace function app.correct_sale(p_auction_id uuid, p_auction_player_id uuid, p_action text,
  p_new_price int, p_new_team_id uuid, p_actor_id text, p_reason text)
returns jsonb language plpgsql as $$
declare ap app.auction_players%rowtype; old_t app.teams%rowtype; new_t app.teams%rowtype; v_price int;
begin
  if coalesce(trim(p_reason), '') = '' then
    return app._result(false, 'REASON_REQUIRED', 'Give a reason for this correction.', p_auction_id);
  end if;
  perform app._lock_floor(p_auction_id);
  select * into ap from app.auction_players where id = p_auction_player_id and auction_id = p_auction_id for update;
  if not found or ap.status not in ('sold','retained') then
    return app._result(false, 'NOT_SOLD', 'Only sold or retained players can be corrected.', p_auction_id);
  end if;
  select * into old_t from app.teams where id = ap.sold_to_team_id for update;

  if p_action = 'price' then
    if p_new_price is null or p_new_price < 0 then
      return app._result(false, 'INVALID', 'Enter a price of zero or more.', p_auction_id);
    end if;
    if old_t.purse_spent - ap.sold_price + p_new_price > old_t.purse_total then
      return app._result(false, 'INSUFFICIENT_PURSE', 'That price would take the team over its purse.', p_auction_id);
    end if;
    update app.teams set purse_spent = purse_spent - ap.sold_price + p_new_price, version = version + 1 where id = old_t.id;
    update app.auction_players set sold_price = p_new_price, version = version + 1 where id = ap.id;
    v_price := p_new_price;
  elsif p_action = 'move' then
    select * into new_t from app.teams where id = p_new_team_id and auction_id = p_auction_id and deleted_at is null for update;
    if not found then
      return app._result(false, 'NOT_FOUND', 'Team not found.', p_auction_id);
    end if;
    if new_t.id = old_t.id then
      return app._result(false, 'INVALID', 'Pick a different team.', p_auction_id);
    end if;
    v_price := coalesce(p_new_price, ap.sold_price);
    if new_t.purse_spent + v_price > new_t.purse_total then
      return app._result(false, 'INSUFFICIENT_PURSE', 'The new team does not have enough purse left.', p_auction_id);
    end if;
    update app.teams set purse_spent = purse_spent - ap.sold_price, version = version + 1 where id = old_t.id;
    update app.teams set purse_spent = purse_spent + v_price, version = version + 1 where id = new_t.id;
    update app.auction_players set sold_to_team_id = new_t.id, sold_price = v_price, version = version + 1 where id = ap.id;
  elsif p_action = 'return' then
    update app.teams set purse_spent = purse_spent - ap.sold_price, version = version + 1 where id = old_t.id;
    update app.auction_players set status = 'pool', sold_to_team_id = null, sold_price = null, sold_at = null,
      version = version + 1 where id = ap.id;
    -- Revoke: the old sale's bids are cancelled too, so a new auction of this player starts clean.
    update app.bids set voided = true, voided_at = clock_timestamp(), void_reason = 'sale_revoked'
      where auction_player_id = ap.id and not voided;
    v_price := null;
  else
    return app._result(false, 'INVALID', 'Unknown correction.', p_auction_id);
  end if;

  update app.floor_state set version = version + 1, server_updated_at = clock_timestamp() where auction_id = p_auction_id;
  perform app._bump(p_auction_id);
  perform app._audit(p_auction_id, 'admin', p_actor_id, 'result.' || p_action, 'auction_player', ap.id::text,
    jsonb_build_object('status', ap.status, 'team_id', ap.sold_to_team_id, 'price', ap.sold_price),
    jsonb_build_object('team_id', coalesce(new_t.id, case when p_action = 'return' then null else old_t.id end), 'price', v_price),
    p_reason);
  return app._result(true, 'OK', case when p_action = 'return' then 'Sale revoked. The points are back with the team and the player is in the pool.' else 'Result corrected.' end, p_auction_id);
end $$;
