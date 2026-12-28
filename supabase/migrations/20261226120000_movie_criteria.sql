-- 15: filme avaliado por critérios. Fotografia, música e atores são obrigatórios;
-- suspense e plot twist podem faltar ("não se aplica") e ficam fora da média.
-- {nota} continua aceita em filme: são as notas antigas e o app em produção até o deploy.

create or replace function public.ratings_validate()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
  v_kind text;
  v_key text;
  v_value jsonb;
begin
  if tg_op = 'UPDATE' and (new.item_id <> old.item_id or new.author_id <> old.author_id) then
    raise exception 'rating_immutable';
  end if;

  select space_id, status, kind into new.space_id, v_status, v_kind
  from public.items where id = new.item_id;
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
    if jsonb_typeof(v_value) <> 'number'
      or (v_value #>> '{}')::numeric not in (1, 2, 3, 4, 5) then
      raise exception 'invalid_criteria';
    end if;
  end loop;

  if v_kind = 'restaurant' then
    if exists (
      select 1 from jsonb_object_keys(new.criteria) k
      where k not in ('ambiente', 'comida', 'atendimento', 'consistencia')
    ) or not (new.criteria ?& array['ambiente', 'comida', 'atendimento']) then
      raise exception 'invalid_criteria';
    end if;
    if new.criteria ? 'consistencia'
      and (select count(*) from public.entries where item_id = new.item_id) < 3 then
      raise exception 'consistency_locked';
    end if;
  elsif v_kind = 'movie' and not (new.criteria ? 'nota') then
    if exists (
      select 1 from jsonb_object_keys(new.criteria) k
      where k not in ('fotografia', 'musica', 'suspense', 'atores', 'plot_twist')
    ) or not (new.criteria ?& array['fotografia', 'musica', 'atores']) then
      raise exception 'invalid_criteria';
    end if;
  elsif v_kind in ('movie', 'experience') then
    if (select array_agg(k) from jsonb_object_keys(new.criteria) k) is distinct from array['nota'] then
      raise exception 'invalid_criteria';
    end if;
  else
    raise exception 'invalid_criteria';
  end if;

  new.updated_at = now();
  return new;
end;
$$;
