-- 04-branding: forma do personagem no perfil e paleta oficial da marca.

alter table public.profiles
  add column shape text not null default 'hexagono'
  check (shape in ('hexagono', 'flor', 'circulo', 'quadrado', 'triangulo', 'gota'));

-- Quem entrou num espaço criado por outra pessoa começa como flor.
update public.profiles p
set shape = 'flor'
where exists (
  select 1
  from public.space_members m
  join public.spaces s on s.id = m.space_id
  where m.user_id = p.id and s.created_by <> p.id
);

-- Cores antigas → cores equivalentes da paleta da marca.
update public.profiles
set color = case upper(color)
  when '#2563EC' then '#2563EB'
  when '#FF97D2' then '#FF2FD0'
  when '#16A34A' then '#12B76A'
  when '#F97316' then '#FF7A1A'
  when '#9333EA' then '#7C3AED'
  when '#DC2626' then '#F43F5E'
  when '#0D9488' then '#06AED4'
  when '#CA8A04' then '#F5B400'
  else color
end
where color is not null;

-- invite_preview passa a devolver a forma no lugar do emoji.
drop function public.invite_preview(text);

create function public.invite_preview(p_code text)
returns table (display_name text, shape text, color text, is_full boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.display_name, p.shape, p.color,
    (select count(*) from public.space_members m where m.space_id = s.id) >= 2
  from public.spaces s
  join public.profiles p on p.id = s.created_by
  where s.invite_code = upper(trim(p_code));
$$;

revoke execute on function public.invite_preview(text) from public, anon;
grant execute on function public.invite_preview(text) to authenticated;
