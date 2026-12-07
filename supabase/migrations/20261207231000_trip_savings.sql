-- 10: meta de economia da viagem e aportes por membro.

alter table public.trips
  add column savings_goal_cents integer check (savings_goal_cents > 0);

create table public.trip_contributions (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references public.trips (id) on delete cascade,
  space_id uuid not null references public.spaces (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  amount_cents integer not null check (amount_cents > 0),
  date date not null default current_date,
  note text check (char_length(note) <= 200),
  created_at timestamptz not null default now()
);

create index trip_contributions_trip on public.trip_contributions (trip_id, date desc);

-- space_id do aporte vem sempre da viagem.
create function public.trip_contributions_set_space()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select space_id into new.space_id from public.trips where id = new.trip_id;
  if new.space_id is null then
    raise exception 'trip_not_found';
  end if;
  return new;
end;
$$;

create trigger trip_contributions_set_space
  before insert on public.trip_contributions
  for each row execute function public.trip_contributions_set_space();

alter table public.trip_contributions enable row level security;

create policy "membros veem aportes" on public.trip_contributions
  for select to authenticated using (public.is_space_member(space_id));
create policy "membros guardam dinheiro" on public.trip_contributions
  for insert to authenticated
  with check (public.is_space_member(space_id) and author_id = auth.uid());
create policy "autor apaga aporte" on public.trip_contributions
  for delete to authenticated
  using (author_id = auth.uid() and public.is_space_member(space_id));
