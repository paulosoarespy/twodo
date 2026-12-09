-- 14c: a visita é do casal. Uma pessoa registra a visita (entries: data, quem registrou, ponto
-- negativo); cada um coloca o próprio comentário (entry_notes) e as próprias fotos (entry_photos).
--
-- As colunas antigas entries.note, dish e photo_path FICAM por enquanto: o app em produção ainda
-- as lê e grava até o merge da 14c. Os dados são copiados para as tabelas novas e um gatilho
-- copia o que o app antigo gravar nesse meio-tempo. Uma migration de limpeza apaga as colunas
-- e o gatilho depois do merge.

create table public.entry_notes (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.entries (id) on delete cascade,
  space_id uuid not null references public.spaces (id) on delete cascade,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  note text check (char_length(note) <= 1000),
  dish text check (char_length(dish) <= 120),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (entry_id, author_id)
);

create table public.entry_photos (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null references public.entries (id) on delete cascade,
  space_id uuid not null references public.spaces (id) on delete cascade,
  author_id uuid default auth.uid() references public.profiles (id) on delete set null,
  path text not null unique,
  created_at timestamptz not null default now()
);

create index entry_notes_entry on public.entry_notes (entry_id, created_at);
create index entry_photos_entry on public.entry_photos (entry_id, created_at);

-- space_id vem sempre da visita.
create function public.entry_child_set_space()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select space_id into new.space_id from public.entries where id = new.entry_id;
  if new.space_id is null then
    raise exception 'entry_not_found';
  end if;
  return new;
end;
$$;

create trigger entry_notes_set_space before insert on public.entry_notes
  for each row execute function public.entry_child_set_space();
create trigger entry_photos_set_space before insert on public.entry_photos
  for each row execute function public.entry_child_set_space();
create trigger entry_notes_touch before update on public.entry_notes
  for each row execute function public.touch_updated_at();

-- Até 10 fotos por pessoa por visita.
create function public.entry_photos_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if (select count(*) from public.entry_photos p
      where p.entry_id = new.entry_id and p.author_id = new.author_id) >= 10 then
    raise exception 'too_many_photos';
  end if;
  return new;
end;
$$;

create trigger entry_photos_limit before insert on public.entry_photos
  for each row when (coalesce(current_setting('twodo.copying', true), '') <> 'on')
  execute function public.entry_photos_limit();

alter table public.entry_notes enable row level security;
alter table public.entry_photos enable row level security;

create policy "membros veem comentários" on public.entry_notes
  for select to authenticated using (public.is_space_member(space_id));
create policy "autor comenta" on public.entry_notes
  for insert to authenticated
  with check (author_id = auth.uid() and public.is_space_member(space_id));
create policy "autor edita comentário" on public.entry_notes
  for update to authenticated
  using (author_id = auth.uid() and public.is_space_member(space_id))
  with check (author_id = auth.uid() and public.is_space_member(space_id));
create policy "autor apaga comentário" on public.entry_notes
  for delete to authenticated
  using (author_id = auth.uid() and public.is_space_member(space_id));

-- Comentário não muda de visita nem de espaço: só texto e prato.
revoke update on public.entry_notes from authenticated, anon;
grant update (note, dish) on public.entry_notes to authenticated;

-- Salvar o próprio comentário numa chamada: cria, edita ou (vazio) apaga.
create function public.save_entry_note(p_entry_id uuid, p_note text, p_dish text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_space uuid;
  v_note text := nullif(btrim(coalesce(p_note, '')), '');
  v_dish text := nullif(btrim(coalesce(p_dish, '')), '');
begin
  select space_id into v_space from public.entries where id = p_entry_id;
  if v_space is null or auth.uid() is null or not public.is_space_member(v_space) then
    raise exception 'entry_not_found';
  end if;
  if v_note is null and v_dish is null then
    delete from public.entry_notes where entry_id = p_entry_id and author_id = auth.uid();
    return;
  end if;
  insert into public.entry_notes (entry_id, space_id, author_id, note, dish)
  values (p_entry_id, v_space, auth.uid(), v_note, v_dish)
  on conflict (entry_id, author_id) do update set note = excluded.note, dish = excluded.dish;
end;
$$;

revoke execute on function public.save_entry_note(uuid, text, text) from public, anon;
grant execute on function public.save_entry_note(uuid, text, text) to authenticated;

create policy "membros veem fotos da visita" on public.entry_photos
  for select to authenticated using (public.is_space_member(space_id));
create policy "autor envia foto" on public.entry_photos
  for insert to authenticated
  with check (author_id = auth.uid() and public.is_space_member(space_id));
create policy "autor apaga foto" on public.entry_photos
  for delete to authenticated
  using (author_id = auth.uid() and public.is_space_member(space_id));
revoke update on public.entry_photos from authenticated, anon;

-- Dados atuais: comentário e prato viram um comentário do autor da visita; a foto vira uma foto dele.
insert into public.entry_notes (entry_id, space_id, author_id, note, dish, created_at, updated_at)
select e.id, e.space_id, e.author_id, e.note, e.dish, e.created_at, e.created_at
from public.entries e
where e.note is not null or e.dish is not null;

insert into public.entry_photos (entry_id, space_id, author_id, path, created_at)
select e.id, e.space_id, e.author_id, e.photo_path, e.created_at
from public.entries e
where e.photo_path is not null
on conflict (path) do nothing;

-- Ponte até a limpeza: o app antigo ainda grava nas colunas de entries.
create function public.entries_legacy_sync()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.note is not null or new.dish is not null then
    insert into public.entry_notes (entry_id, space_id, author_id, note, dish)
    values (new.id, new.space_id, new.author_id, new.note, new.dish)
    on conflict (entry_id, author_id) do update set note = excluded.note, dish = excluded.dish;
  end if;
  if new.photo_path is not null then
    insert into public.entry_photos (entry_id, space_id, author_id, path)
    values (new.id, new.space_id, new.author_id, new.photo_path)
    on conflict (path) do nothing;
  end if;
  return new;
end;
$$;

create trigger entries_legacy_sync
  after insert or update of note, dish, photo_path on public.entries
  for each row when (coalesce(current_setting('twodo.copying', true), '') <> 'on')
  execute function public.entries_legacy_sync();

-- A visita só é apagada por quem a registrou, e só se não tiver comentário nem foto do par.
-- Conteúdo de quem já saiu do espaço não segura a visita (essa pessoa levou a cópia dela).
create function public.entry_has_partner_content(p_entry_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.entry_notes n
    join public.space_members m on m.space_id = n.space_id and m.user_id = n.author_id
    where n.entry_id = p_entry_id and n.author_id <> auth.uid()
  ) or exists (
    select 1 from public.entry_photos p
    join public.space_members m on m.space_id = p.space_id and m.user_id = p.author_id
    where p.entry_id = p_entry_id and p.author_id <> auth.uid()
  );
$$;

revoke execute on function public.entry_has_partner_content(uuid) from public, anon;
grant execute on function public.entry_has_partner_content(uuid) to authenticated;

drop policy "autor apaga registro" on public.entries;
create policy "autor apaga registro" on public.entries
  for delete to authenticated
  using (
    author_id = auth.uid()
    and public.is_space_member(space_id)
    and not public.entry_has_partner_content(id)
  );

-- leave_space (13) passa a copiar a visita do casal: quem sai leva as visitas dos itens copiados
-- em que registrou, comentou ou pôs foto, com o próprio comentário e as próprias fotos.
create or replace function public.leave_space(p_user uuid, p_copy boolean default true)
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

    -- Visitas dos itens copiados em que a pessoa registrou, comentou ou pôs foto.
    create temp table _leave_entries (old_id uuid primary key, new_id uuid not null, new_item uuid not null) on commit drop;
    insert into _leave_entries
    select e.id, gen_random_uuid(), m.new_id
    from public.entries e join _leave_map m on m.old_id = e.item_id
    where e.author_id = p_user
       or exists (select 1 from public.entry_notes n where n.entry_id = e.id and n.author_id = p_user)
       or exists (select 1 from public.entry_photos p where p.entry_id = e.id and p.author_id = p_user);

    insert into public.entries (id, item_id, space_id, date, author_id, negative, created_at)
    select le.new_id, le.new_item, v_new, e.date, p_user, e.negative, e.created_at
    from public.entries e join _leave_entries le on le.old_id = e.id;

    insert into public.entry_notes (entry_id, space_id, author_id, note, dish, created_at, updated_at)
    select le.new_id, v_new, p_user, n.note, n.dish, n.created_at, n.updated_at
    from public.entry_notes n join _leave_entries le on le.old_id = n.entry_id
    where n.author_id = p_user;

    create temp table _leave_photos (old_path text, new_path text) on commit drop;
    insert into _leave_photos
    select p.path,
      v_new::text || '/' || le.new_item::text || '/' || le.new_id::text || '/' || regexp_replace(p.path, '^.*/', '')
    from public.entry_photos p join _leave_entries le on le.old_id = p.entry_id
    where p.author_id = p_user;

    insert into public.entry_photos (entry_id, space_id, author_id, path, created_at)
    select le.new_id, v_new, p_user, lp.new_path, p.created_at
    from public.entry_photos p
    join _leave_entries le on le.old_id = p.entry_id
    join _leave_photos lp on lp.old_path = p.path
    where p.author_id = p_user;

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
