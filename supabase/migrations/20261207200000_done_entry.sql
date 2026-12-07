-- 08b: item que fica "done" sem registro ganha um registro de hoje (fuso de São Paulo).
create function public.items_done_entry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.status = 'done'
    and (tg_op = 'INSERT' or old.status is distinct from 'done')
    and not exists (select 1 from public.entries where item_id = new.id) then
    insert into public.entries (item_id, space_id, date, author_id)
    values (
      new.id,
      new.space_id,
      (now() at time zone 'America/Sao_Paulo')::date,
      coalesce(auth.uid(), new.created_by)
    );
  end if;
  return null;
end;
$$;

create trigger items_done_entry
  after insert or update of status on public.items
  for each row execute function public.items_done_entry();

-- Backfill: itens feitos sem registro.
insert into public.entries (item_id, space_id, date, author_id)
select i.id, i.space_id, (i.created_at at time zone 'America/Sao_Paulo')::date, i.created_by
from public.items i
where i.status = 'done'
  and not exists (select 1 from public.entries e where e.item_id = i.id);

-- Quem avaliou vários itens de uma vez (listas sem uma chamada por item).
create function public.rating_authors_many(p_item_ids uuid[])
returns table (item_id uuid, author_id uuid)
language sql
stable
security definer
set search_path = ''
as $$
  select r.item_id, r.author_id
  from public.ratings r
  join public.items i on i.id = r.item_id
  where r.item_id = any(p_item_ids) and public.is_space_member(i.space_id);
$$;

revoke execute on function public.rating_authors_many(uuid[]) from public, anon;
grant execute on function public.rating_authors_many(uuid[]) to authenticated;
