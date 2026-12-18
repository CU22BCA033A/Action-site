-- 0010: Capped or uncapped, Student or Staff, and no more domestic/overseas.
--
-- The owner's leagues do not use domestic/overseas. It is switched off for
-- every auction and every player is put back to the default, so the overseas
-- limit can never block a bid. The column stays for older exports.
--
-- Player types default to Student and Staff (the admin can still edit the
-- list per auction). Players and registrations get an optional capped flag:
-- true = capped, false = uncapped, null = not set.

update app.auctions set use_nationality = false, max_overseas = 0 where use_nationality or max_overseas <> 0;
update app.players set nationality_group = 'domestic' where nationality_group <> 'domestic';
update app.player_registrations set nationality_group = 'domestic' where nationality_group <> 'domestic';

alter table app.auctions alter column player_types set default '{Student,Staff}';
update app.auctions set player_types = '{Student,Staff}' where cardinality(player_types) = 0;

alter table app.players add column if not exists capped boolean;
alter table app.player_registrations add column if not exists capped boolean;

create or replace function app.public_player_json(p app.players) returns jsonb
language sql stable as $$
  select jsonb_build_object(
    'id', p.id, 'fullName', p.full_name, 'photoPath', p.photo_path, 'roleKey', p.role_key,
    'subRole', p.sub_role, 'category', p.category, 'tags', to_jsonb(p.tags),
    'nationalityGroup', p.nationality_group, 'playerType', p.player_type, 'capped', p.capped,
    'stats', p.stats, 'bioShort', p.bio_short,
    'ageGroup', app.age_group(p.date_of_birth));
$$;
