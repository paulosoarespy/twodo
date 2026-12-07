-- 09: modo match. Cada membro curte ou passa itens "quero"; a escolha do outro nunca sai do banco,
-- só o match (todos os membros curtiram).

create table public.swipes (
  item_id uuid not null references public.items (id) on delete cascade,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  space_id uuid not null references public.spaces (id) on delete cascade,
  choice text not null check (choice in ('like', 'pass')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (item_id, author_id)
);

create index swipes_space on public.swipes (space_id);

create function public.swipes_set_space()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select space_id into new.space_id from public.items where id = new.item_id;
  if new.space_id is null then
    raise exception 'item_not_found';
  end if;
  return new;
end;
$$;

create trigger swipes_set_space
  before insert on public.swipes
  for each row execute function public.swipes_set_space();

create trigger swipes_touch before update on public.swipes
  for each row execute function public.touch_updated_at();

alter table public.swipes enable row level security;

create policy "autor vê o próprio swipe" on public.swipes
  for select to authenticated
  using (author_id = auth.uid() and public.is_space_member(space_id));
create policy "autor cria swipe" on public.swipes
  for insert to authenticated
  with check (author_id = auth.uid() and public.is_space_member(space_id));
create policy "autor muda swipe" on public.swipes
  for update to authenticated
  using (author_id = auth.uid() and public.is_space_member(space_id))
  with check (author_id = auth.uid() and public.is_space_member(space_id));
create policy "autor apaga swipe" on public.swipes
  for delete to authenticated
  using (author_id = auth.uid() and public.is_space_member(space_id));

-- Grava minha escolha; devolve true se eu curti e todos os membros (2) já curtiram.
create function public.swipe(p_item_id uuid, p_choice text)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_space uuid;
  v_status text;
  v_likes int;
  v_members int;
begin
  if p_choice is null or p_choice not in ('like', 'pass') then
    raise exception 'invalid_choice';
  end if;
  select space_id, status into v_space, v_status from public.items where id = p_item_id;
  if v_space is null or not public.is_space_member(v_space) then
    raise exception 'item_not_found';
  end if;

  insert into public.swipes (item_id, author_id, space_id, choice)
  values (p_item_id, auth.uid(), v_space, p_choice)
  on conflict (item_id, author_id) do update set choice = excluded.choice;

  if p_choice <> 'like' or v_status <> 'want' then
    return false;
  end if;
  select count(*) into v_members from public.space_members where space_id = v_space;
  select count(*) into v_likes
  from public.swipes s
  join public.space_members m on m.user_id = s.author_id and m.space_id = v_space
  where s.item_id = p_item_id and s.choice = 'like';
  return v_members = 2 and v_likes = 2;
end;
$$;

-- Itens "quero" do meu espaço curtidos pelos dois membros, match mais recente primeiro.
create function public.space_matches(p_kind text)
returns setof public.items
language sql
stable
security definer
set search_path = ''
as $$
  select i.*
  from public.items i
  where i.kind = p_kind
    and i.status = 'want'
    and public.is_space_member(i.space_id)
    and (select count(*) from public.space_members m where m.space_id = i.space_id) = 2
    and (
      select count(*)
      from public.swipes s
      join public.space_members m on m.user_id = s.author_id and m.space_id = i.space_id
      where s.item_id = i.id and s.choice = 'like'
    ) = 2
  order by (select max(s.updated_at) from public.swipes s where s.item_id = i.id) desc;
$$;

-- Itens "quero" do meu espaço em que eu ainda não fiz swipe, mais antigos primeiro.
create function public.swipe_queue(p_kind text)
returns setof public.items
language sql
stable
security invoker
set search_path = ''
as $$
  select i.*
  from public.items i
  where i.kind = p_kind
    and i.status = 'want'
    and not exists (
      select 1 from public.swipes s where s.item_id = i.id and s.author_id = auth.uid()
    )
  order by i.created_at;
$$;

revoke execute on function public.swipe(uuid, text) from public, anon;
revoke execute on function public.space_matches(text) from public, anon;
revoke execute on function public.swipe_queue(text) from public, anon;
grant execute on function public.swipe(uuid, text) to authenticated;
grant execute on function public.space_matches(text) to authenticated;
grant execute on function public.swipe_queue(text) to authenticated;
