-- 05: nota às cegas. Vejo a avaliação do outro só depois de avaliar o mesmo item.

create function public.has_rated(p_item_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.ratings where item_id = p_item_id and author_id = auth.uid()
  );
$$;

create function public.rating_authors(p_item_id uuid)
returns setof uuid
language sql
stable
security definer
set search_path = ''
as $$
  select r.author_id
  from public.ratings r
  join public.items i on i.id = r.item_id
  where r.item_id = p_item_id and public.is_space_member(i.space_id);
$$;

revoke execute on function public.has_rated(uuid) from public, anon;
revoke execute on function public.rating_authors(uuid) from public, anon;
grant execute on function public.has_rated(uuid) to authenticated;
grant execute on function public.rating_authors(uuid) to authenticated;

drop policy "membros veem avaliações" on public.ratings;
create policy "membros veem avaliações" on public.ratings
  for select to authenticated
  using (
    public.is_space_member(space_id)
    and (author_id = auth.uid() or public.has_rated(item_id))
  );
