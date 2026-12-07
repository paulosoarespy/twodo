-- 11: índice dos matches e erro único no vínculo de viagem.

-- space_matches procura curtidas por espaço e item.
create index swipes_space_like on public.swipes (space_id, item_id) where choice = 'like';

-- Quem é de fora recebe sempre 'item_not_in_space': viagem inexistente, viagem de outro
-- espaço e item de outro espaço não se distinguem (não revela se o id existe).
create or replace function public.trip_items_validate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_item_space uuid;
  v_kind text;
begin
  select space_id into new.space_id from public.trips where id = new.trip_id;
  if new.space_id is null or not public.is_space_member(new.space_id) then
    raise exception 'item_not_in_space';
  end if;
  select space_id, kind into v_item_space, v_kind from public.items where id = new.item_id;
  if v_item_space is distinct from new.space_id then
    raise exception 'item_not_in_space';
  end if;
  if v_kind not in ('restaurant', 'experience') then
    raise exception 'invalid_trip_item';
  end if;
  return new;
end;
$$;
