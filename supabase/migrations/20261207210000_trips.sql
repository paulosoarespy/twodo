-- 08b: viagens. Não são items: estado vem das datas; ligam restaurantes e experiências do espaço.
create table public.trips (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  destination text not null check (char_length(trim(destination)) between 1 and 120),
  start_date date,
  end_date date,
  lodging_cost_cents integer check (lodging_cost_cents >= 0),
  notes text check (char_length(notes) <= 1000),
  created_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (end_date is null or (start_date is not null and end_date >= start_date))
);

create index trips_space on public.trips (space_id, start_date);

create trigger trips_touch before update on public.trips
  for each row execute function public.touch_updated_at();

create table public.trip_items (
  trip_id uuid not null references public.trips (id) on delete cascade,
  item_id uuid not null references public.items (id) on delete cascade,
  space_id uuid not null references public.spaces (id) on delete cascade,
  added_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (trip_id, item_id)
);

create index trip_items_item on public.trip_items (item_id);

-- space_id vem da viagem; o item tem de ser do mesmo espaço e ser restaurante ou experiência.
create function public.trip_items_validate()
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
  if new.space_id is null then
    raise exception 'trip_not_found';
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

create trigger trip_items_validate
  before insert on public.trip_items
  for each row execute function public.trip_items_validate();

alter table public.trips enable row level security;
alter table public.trip_items enable row level security;

create policy "membros veem viagens" on public.trips
  for select to authenticated using (public.is_space_member(space_id));
create policy "membros criam viagens" on public.trips
  for insert to authenticated
  with check (public.is_space_member(space_id) and created_by = auth.uid());
create policy "membros editam viagens" on public.trips
  for update to authenticated
  using (public.is_space_member(space_id))
  with check (public.is_space_member(space_id));
create policy "membros apagam viagens" on public.trips
  for delete to authenticated using (public.is_space_member(space_id));

create policy "membros veem itens da viagem" on public.trip_items
  for select to authenticated using (public.is_space_member(space_id));
create policy "membros ligam itens" on public.trip_items
  for insert to authenticated
  with check (public.is_space_member(space_id) and added_by = auth.uid());
create policy "membros desligam itens" on public.trip_items
  for delete to authenticated using (public.is_space_member(space_id));
