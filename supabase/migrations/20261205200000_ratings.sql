-- 03b: avaliação de cada membro por item.

create table public.ratings (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  space_id uuid not null references public.spaces (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  criteria jsonb not null,
  updated_at timestamptz not null default now(),
  unique (item_id, author_id)
);

create function public.ratings_validate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
  v_key text;
  v_value jsonb;
begin
  if tg_op = 'UPDATE' and (new.item_id <> old.item_id or new.author_id <> old.author_id) then
    raise exception 'rating_immutable';
  end if;

  select space_id, status into new.space_id, v_status from public.items where id = new.item_id;
  if v_status is null then
    raise exception 'item_not_found';
  end if;
  if v_status <> 'done' then
    raise exception 'item_not_done';
  end if;

  if jsonb_typeof(new.criteria) <> 'object' then
    raise exception 'invalid_criteria';
  end if;
  for v_key, v_value in select * from jsonb_each(new.criteria) loop
    if v_key not in ('ambiente', 'comida', 'atendimento', 'consistencia') then
      raise exception 'invalid_criteria';
    end if;
    if jsonb_typeof(v_value) <> 'number'
      or (v_value #>> '{}')::numeric not in (1, 2, 3, 4, 5) then
      raise exception 'invalid_criteria';
    end if;
  end loop;
  if not (new.criteria ?& array['ambiente', 'comida', 'atendimento']) then
    raise exception 'invalid_criteria';
  end if;

  if new.criteria ? 'consistencia'
    and (select count(*) from public.entries where item_id = new.item_id) < 3 then
    raise exception 'consistency_locked';
  end if;

  new.updated_at = now();
  return new;
end;
$$;

create trigger ratings_validate
  before insert or update on public.ratings
  for each row execute function public.ratings_validate();

alter table public.ratings enable row level security;

create policy "membros veem avaliações" on public.ratings
  for select to authenticated using (public.is_space_member(space_id));
create policy "autor cria avaliação" on public.ratings
  for insert to authenticated
  with check (author_id = auth.uid() and public.is_space_member(space_id));
create policy "autor edita avaliação" on public.ratings
  for update to authenticated
  using (author_id = auth.uid() and public.is_space_member(space_id))
  with check (author_id = auth.uid() and public.is_space_member(space_id));
create policy "autor apaga avaliação" on public.ratings
  for delete to authenticated
  using (author_id = auth.uid() and public.is_space_member(space_id));
