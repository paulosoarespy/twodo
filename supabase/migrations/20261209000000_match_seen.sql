-- 14b: "Deu match!" aparece para os dois. Cada pessoa marca os matches que já viu;
-- quem não estava no celular vê a comemoração na próxima vez que abrir a Home ou o Match.

create table public.match_seen (
  item_id uuid not null references public.items (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  space_id uuid not null references public.spaces (id) on delete cascade,
  seen_at timestamptz not null default now(),
  primary key (item_id, user_id)
);

create index match_seen_user on public.match_seen (user_id);

alter table public.match_seen enable row level security;

create policy "vê o que já viu" on public.match_seen
  for select to authenticated
  using (user_id = auth.uid() and public.is_space_member(space_id));
create policy "marca como visto" on public.match_seen
  for insert to authenticated
  with check (user_id = auth.uid() and public.is_space_member(space_id));

-- Matches do meu espaço (todos os kinds) que eu ainda não vi, mais recente primeiro.
-- Mesma regra de space_matches: item "quero", espaço com 2 membros, os 2 curtiram.
create function public.unseen_matches()
returns setof public.items
language sql
stable
security definer
set search_path = ''
as $$
  select i.*
  from public.items i
  where i.status = 'want'
    and public.is_space_member(i.space_id)
    and (select count(*) from public.space_members m where m.space_id = i.space_id) = 2
    and (
      select count(*)
      from public.swipes s
      join public.space_members m on m.user_id = s.author_id and m.space_id = i.space_id
      where s.item_id = i.id and s.choice = 'like'
    ) = 2
    and not exists (
      select 1 from public.match_seen v where v.item_id = i.id and v.user_id = auth.uid()
    )
  order by (select max(s.updated_at) from public.swipes s where s.item_id = i.id) desc;
$$;

-- Marca como vistos; ignora ids de fora do meu espaço e repetidos.
create function public.mark_matches_seen(p_item_ids uuid[])
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.match_seen (item_id, user_id, space_id)
  select i.id, auth.uid(), i.space_id
  from public.items i
  where i.id = any (p_item_ids)
    and public.is_space_member(i.space_id)
  on conflict (item_id, user_id) do nothing;
$$;

-- swipe() passa a marcar como visto para quem fez o último like (já vê a comemoração na hora).
create or replace function public.swipe(p_item_id uuid, p_choice text)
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
  if v_members = 2 and v_likes = 2 then
    insert into public.match_seen (item_id, user_id, space_id)
    values (p_item_id, auth.uid(), v_space)
    on conflict (item_id, user_id) do nothing;
    return true;
  end if;
  return false;
end;
$$;

-- Matches que já existiam: vistos pelos dois (não despejar comemorações antigas de uma vez).
insert into public.match_seen (item_id, user_id, space_id)
select i.id, m.user_id, i.space_id
from public.items i
join public.space_members m on m.space_id = i.space_id
where i.status = 'want'
  and (select count(*) from public.space_members mm where mm.space_id = i.space_id) = 2
  and (
    select count(*)
    from public.swipes s
    join public.space_members sm on sm.user_id = s.author_id and sm.space_id = i.space_id
    where s.item_id = i.id and s.choice = 'like'
  ) = 2
on conflict (item_id, user_id) do nothing;

revoke execute on function public.unseen_matches() from public, anon;
revoke execute on function public.mark_matches_seen(uuid[]) from public, anon;
grant execute on function public.unseen_matches() to authenticated;
grant execute on function public.mark_matches_seen(uuid[]) to authenticated;
