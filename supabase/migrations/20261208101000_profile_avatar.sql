-- 13: avatar por forma (padrão) ou foto. Foto no bucket público "avatars", pasta = user_id.

alter table public.profiles
  add column avatar_kind text not null default 'shape' check (avatar_kind in ('shape', 'photo')),
  add column avatar_url text check (avatar_url is null or avatar_url ~ '^https://');

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 524288, array['image/webp', 'image/jpeg', 'image/png'])
on conflict (id) do nothing;

create policy "cada um sobe o próprio avatar" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "cada um troca o próprio avatar" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "cada um apaga o próprio avatar" on storage.objects
  for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
-- upsert do storage precisa ler o objeto existente.
create policy "cada um vê o próprio avatar" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Membros com avatar e a dona do espaço.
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
        jsonb_build_object(
          'id', p.id, 'display_name', p.display_name, 'shape', p.shape, 'color', p.color,
          'avatar_kind', p.avatar_kind, 'avatar_url', p.avatar_url
        )
        order by m.joined_at
      )
      from public.space_members m
      join public.profiles p on p.id = m.user_id
      where m.space_id = (select id from my_space)
    ), '[]'::jsonb)
  );
$$;
