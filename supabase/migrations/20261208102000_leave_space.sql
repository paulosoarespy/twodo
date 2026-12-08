-- 13: sair do espaço, remover o par e apagar a conta numa função só.
-- Quem sai leva uma cópia do que criou para um espaço novo; o espaço original fica com tudo.

-- Durante a cópia (flag da transação twodo.copying), os gatilhos que criam registro,
-- marcam como feito ou revalidam nota não rodam: os dados já vêm prontos do espaço original.
drop trigger items_done_entry on public.items;
create trigger items_done_entry
  after insert or update of status on public.items
  for each row when (coalesce(current_setting('twodo.copying', true), '') <> 'on')
  execute function public.items_done_entry();

drop trigger entries_mark_done on public.entries;
create trigger entries_mark_done
  after insert on public.entries
  for each row when (coalesce(current_setting('twodo.copying', true), '') <> 'on')
  execute function public.entries_mark_done();

drop trigger ratings_validate on public.ratings;
create trigger ratings_validate
  before insert on public.ratings
  for each row when (coalesce(current_setting('twodo.copying', true), '') <> 'on')
  execute function public.ratings_validate();

create function public.leave_space(p_user uuid, p_copy boolean default true)
returns table (new_space_id uuid, old_path text, new_path text)
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_service boolean := coalesce(auth.role(), '') = 'service_role';
  v_space public.spaces;
  v_other uuid;
  v_new uuid;
begin
  select s.* into v_space from public.spaces s
  join public.space_members m on m.space_id = s.id
  where m.user_id = p_user;
  if not found then
    raise exception 'not_member';
  end if;

  if not v_service then
    if auth.uid() is null then
      raise exception 'not_authenticated';
    end if;
    -- Só a própria pessoa sai; só a dona remove o outro; sem cópia, só o servidor (apagar conta).
    if not p_copy or (p_user <> auth.uid() and v_space.created_by <> auth.uid()) then
      raise exception 'forbidden';
    end if;
  end if;

  select user_id into v_other from public.space_members
  where space_id = v_space.id and user_id <> p_user;

  if v_other is null and p_copy then
    raise exception 'alone_in_space';
  end if;

  if p_copy then
    perform set_config('twodo.copying', 'on', true);

    loop
      begin
        insert into public.spaces (name, created_by) values (v_space.name, p_user)
        returning id into v_new;
        exit;
      exception when unique_violation then
      end;
    end loop;

    create temp table _leave_map (old_id uuid primary key, new_id uuid not null) on commit drop;
    insert into _leave_map
    select i.id, gen_random_uuid() from public.items i
    where i.space_id = v_space.id and i.created_by = p_user;

    insert into public.items (id, space_id, kind, status, favorite, rewatch, source, external_id,
      title, image_url, metadata, tags, created_by, created_at, updated_at)
    select m.new_id, v_new, i.kind, i.status, i.favorite, i.rewatch, i.source, i.external_id,
      i.title, i.image_url, i.metadata, i.tags, p_user, i.created_at, i.updated_at
    from public.items i join _leave_map m on m.old_id = i.id;

    create temp table _leave_photos (old_path text, new_path text) on commit drop;
    insert into public.entries (item_id, space_id, date, author_id, note, dish, negative, photo_path, created_at)
      select m.new_id, v_new, e.date, p_user, e.note, e.dish, e.negative,
        case when e.photo_path is null then null
          else v_new::text || '/' || m.new_id::text || '/' || regexp_replace(e.photo_path, '^.*/', '') end,
        e.created_at
      from public.entries e join _leave_map m on m.old_id = e.item_id
      where e.author_id = p_user;
    insert into _leave_photos
    select e.photo_path,
      v_new::text || '/' || m.new_id::text || '/' || regexp_replace(e.photo_path, '^.*/', '')
    from public.entries e join _leave_map m on m.old_id = e.item_id
    where e.author_id = p_user and e.photo_path is not null;

    insert into public.ratings (item_id, space_id, author_id, criteria, updated_at)
    select m.new_id, v_new, p_user, r.criteria, r.updated_at
    from public.ratings r join _leave_map m on m.old_id = r.item_id
    where r.author_id = p_user;

    create temp table _leave_trips (old_id uuid primary key, new_id uuid not null) on commit drop;
    insert into _leave_trips
    select t.id, gen_random_uuid() from public.trips t
    where t.space_id = v_space.id and t.created_by = p_user;

    insert into public.trips (id, space_id, destination, start_date, end_date, lodging_cost_cents,
      lodging_name, lodging_url, savings_goal_cents, notes, created_by, created_at, updated_at)
    select lt.new_id, v_new, t.destination, t.start_date, t.end_date, t.lodging_cost_cents,
      t.lodging_name, t.lodging_url, t.savings_goal_cents, t.notes, p_user, t.created_at, t.updated_at
    from public.trips t join _leave_trips lt on lt.old_id = t.id;

    insert into public.trip_items (trip_id, item_id, space_id, added_by, created_at)
    select lt.new_id, m.new_id, v_new, p_user, ti.created_at
    from public.trip_items ti
    join _leave_trips lt on lt.old_id = ti.trip_id
    join _leave_map m on m.old_id = ti.item_id;

    insert into public.trip_contributions (trip_id, space_id, author_id, amount_cents, date, note, created_at)
    select lt.new_id, v_new, p_user, c.amount_cents, c.date, c.note, c.created_at
    from public.trip_contributions c join _leave_trips lt on lt.old_id = c.trip_id
    where c.author_id = p_user;

    perform set_config('twodo.copying', 'off', true);
  end if;

  delete from public.space_members where space_id = v_space.id and user_id = p_user;
  -- Swipes de quem saiu não contam mais no match.
  delete from public.swipes where space_id = v_space.id and author_id = p_user;

  select user_id into v_other from public.space_members where space_id = v_space.id;
  if v_other is null then
    delete from public.spaces where id = v_space.id;
  else
    loop
      begin
        update public.spaces
        set invite_code = public.generate_invite_code(),
            created_by = case when created_by = p_user then v_other else created_by end
        where id = v_space.id;
        exit;
      exception when unique_violation then
      end;
    end loop;
  end if;

  if p_copy then
    insert into public.space_members (space_id, user_id) values (v_new, p_user);
    return query select v_new, p.old_path, p.new_path from _leave_photos p;
    if not found then
      return query select v_new, null::text, null::text;
    end if;
  end if;
end;
$$;

revoke all on function public.leave_space(uuid, boolean) from public, anon;
grant execute on function public.leave_space(uuid, boolean) to authenticated, service_role;
