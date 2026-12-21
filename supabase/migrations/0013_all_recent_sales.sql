-- 0013: Recent sales keep every sold player.
--
-- The live room's Recent sales panel shows a card for every sold player, so
-- the snapshot now carries up to 300 sales (newest first) instead of 12.
-- The rest of public_snapshot is unchanged from 0004.

create or replace function app.public_snapshot(p_auction_id uuid) returns jsonb
language plpgsql stable as $$
declare a app.auctions%rowtype; f app.floor_state%rowtype; v jsonb;
begin
  select * into a from app.auctions where id = p_auction_id and deleted_at is null;
  if not found then return null; end if;
  select * into f from app.floor_state where auction_id = p_auction_id;

  v := jsonb_build_object(
    'auction', app.auction_public_json(a),
    'floor', app.floor_json(p_auction_id),
    'currentPlayer', (
      select app.public_player_json(p) || jsonb_build_object(
        'auctionPlayerId', ap.id, 'lotNo', ap.lot_no, 'basePrice', ap.base_price, 'setName', ap.set_name, 'status', ap.status,
        'previousTeamId', ap.previous_team_id, 'round', ap.round)
      from app.auction_players ap join app.players p on p.id = ap.player_id
      where ap.id = f.current_auction_player_id),
    'bids', coalesce((
      select jsonb_agg(x order by x->>'createdAt' desc) from (
        select jsonb_build_object('id', b.id, 'teamId', b.team_id, 'amount', b.amount, 'createdAt', b.created_at,
          'auctionPlayerId', b.auction_player_id, 'playerName', p.full_name, 'source', b.source) x
        from app.bids b join app.auction_players ap on ap.id = b.auction_player_id join app.players p on p.id = ap.player_id
        where b.auction_id = p_auction_id and not b.voided
        order by b.created_at desc, b.id desc limit 20) q), '[]'::jsonb),
    'teams', coalesce((
      select jsonb_agg(app.team_public_json(t) order by t.name)
      from app.teams t where t.auction_id = p_auction_id and t.deleted_at is null), '[]'::jsonb),
    'totals', (
      select jsonb_build_object(
        'purseTotal', coalesce(sum(t.purse_total), 0)::int,
        'spent', coalesce(sum(t.purse_spent), 0)::int,
        'remaining', coalesce(sum(t.purse_total - t.purse_spent), 0)::int)
      from app.teams t where t.auction_id = p_auction_id and t.deleted_at is null),
    'counts', (
      select jsonb_build_object(
        'pool', count(*) filter (where ap.status = 'pool'),
        'onFloor', count(*) filter (where ap.status = 'on_floor'),
        'sold', count(*) filter (where ap.status = 'sold'),
        'unsold', count(*) filter (where ap.status = 'unsold'),
        'retained', count(*) filter (where ap.status = 'retained'),
        'total', count(*))
      from app.auction_players ap join app.players p on p.id = ap.player_id
      where ap.auction_id = p_auction_id and p.deleted_at is null),
    'queue', coalesce((
      select jsonb_agg(x) from (
        select jsonb_build_object('auctionPlayerId', ap.id, 'lotNo', ap.lot_no, 'playerId', p.id, 'fullName', p.full_name,
          'photoPath', p.photo_path, 'roleKey', p.role_key, 'subRole', p.sub_role, 'category', p.category,
          'nationalityGroup', p.nationality_group, 'setName', ap.set_name, 'basePrice', ap.base_price) x
        from app.auction_players ap join app.players p on p.id = ap.player_id
        where ap.auction_id = p_auction_id and ap.status = 'pool' and p.deleted_at is null
          and app.player_is_public(p.date_of_birth, p.guardian_consent)
        order by ap.set_order, ap.queue_position, p.full_name limit 12) q), '[]'::jsonb),
    'recentSales', coalesce((
      select jsonb_agg(x) from (
        select jsonb_build_object('auctionPlayerId', ap.id, 'lotNo', ap.lot_no, 'playerId', p.id, 'fullName', p.full_name,
          'photoPath', p.photo_path, 'roleKey', p.role_key, 'teamId', ap.sold_to_team_id, 'price', ap.sold_price,
          'soldAt', ap.sold_at, 'status', ap.status) x
        from app.auction_players ap join app.players p on p.id = ap.player_id
        where ap.auction_id = p_auction_id and ap.status = 'sold'
        order by ap.sold_at desc nulls last limit 300) q), '[]'::jsonb),
    'serverTime', clock_timestamp());
  return v;
end $$;
