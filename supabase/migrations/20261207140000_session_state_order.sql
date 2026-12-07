-- 07: espaço escolhido em ordem fixa (o mais antigo), caso um dia haja mais de um por pessoa.

create or replace function public.session_state()
returns jsonb
language sql
stable
security invoker
set search_path = ''
as $$
  with me as (
    select p.* from public.profiles p where p.id = auth.uid()
  ),
  my_space as (
    select s.* from public.spaces s
    join public.space_members m on m.space_id = s.id
    where m.user_id = auth.uid()
    order by m.joined_at, s.id
    limit 1
  )
  select jsonb_build_object(
    'profile', (select to_jsonb(me) from me),
    'space', (select to_jsonb(my_space) from my_space),
    'members', coalesce((
      select jsonb_agg(
        jsonb_build_object('id', p.id, 'display_name', p.display_name, 'shape', p.shape, 'color', p.color)
        order by m.joined_at
      )
      from public.space_members m
      join public.profiles p on p.id = m.user_id
      where m.space_id = (select id from my_space)
    ), '[]'::jsonb)
  );
$$;
