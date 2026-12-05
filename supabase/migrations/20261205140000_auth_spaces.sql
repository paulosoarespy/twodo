-- 02-auth: perfis, espaços, membros, RLS e funções de convite.

-- Perfis -------------------------------------------------------------------
create table public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) between 1 and 30),
  icon text,
  color text check (color ~ '^#[0-9A-Fa-f]{6}$'),
  onboarded_at timestamptz,
  created_at timestamptz not null default now()
);

create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id) values (new.id);
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Espaços e membros --------------------------------------------------------
create function public.generate_invite_code()
returns text
language sql
volatile
set search_path = ''
as $$
  select string_agg(
    substr('ABCDEFGHJKLMNPQRSTUVWXYZ23456789', 1 + floor(random() * 32)::int, 1), ''
  )
  from generate_series(1, 6);
$$;

create table public.spaces (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'Nosso espaço' check (char_length(name) between 1 and 60),
  invite_code text not null unique default public.generate_invite_code(),
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.space_members (
  space_id uuid not null references public.spaces (id) on delete cascade,
  user_id uuid not null references auth.users (id) on delete cascade,
  joined_at timestamptz not null default now(),
  primary key (space_id, user_id),
  unique (user_id) -- MVP: um espaço por pessoa
);

create function public.enforce_space_limit()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  -- Trava o espaço para duas entradas simultâneas não passarem do limite.
  perform 1 from public.spaces where id = new.space_id for update;
  if (select count(*) from public.space_members where space_id = new.space_id) >= 2 then
    raise exception 'space_full';
  end if;
  return new;
end;
$$;

create trigger space_members_limit
  before insert on public.space_members
  for each row execute function public.enforce_space_limit();

-- Auxiliares de RLS (security definer evita recursão nas policies) ---------
create function public.is_space_member(p_space_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.space_members
    where space_id = p_space_id and user_id = auth.uid()
  );
$$;

create function public.shares_space_with(p_user_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.space_members mine
    join public.space_members theirs on theirs.space_id = mine.space_id
    where mine.user_id = auth.uid() and theirs.user_id = p_user_id
  );
$$;

-- RLS ----------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.spaces enable row level security;
alter table public.space_members enable row level security;

create policy "ver o próprio perfil e o do parceiro" on public.profiles
  for select to authenticated
  using (id = auth.uid() or public.shares_space_with(id));

create policy "editar o próprio perfil" on public.profiles
  for update to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "membros veem o espaço" on public.spaces
  for select to authenticated
  using (public.is_space_member(id));

create policy "membros veem os membros" on public.space_members
  for select to authenticated
  using (public.is_space_member(space_id));

-- Sem policies de insert/update/delete em spaces e space_members:
-- só as funções abaixo alteram essas tabelas.

-- Funções de espaço --------------------------------------------------------
create function public.create_space(p_name text default null)
returns public.spaces
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_space public.spaces;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;
  if exists (select 1 from public.space_members where user_id = auth.uid()) then
    raise exception 'already_member';
  end if;

  loop
    begin
      insert into public.spaces (name, created_by)
      values (coalesce(nullif(trim(p_name), ''), 'Nosso espaço'), auth.uid())
      returning * into v_space;
      exit;
    exception when unique_violation then
      -- código de convite repetido: tenta outro
    end;
  end loop;

  insert into public.space_members (space_id, user_id) values (v_space.id, auth.uid());
  return v_space;
end;
$$;

create function public.join_space(p_code text)
returns public.spaces
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_space public.spaces;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  select * into v_space from public.spaces
  where invite_code = upper(trim(p_code));
  if not found then
    raise exception 'invite_not_found';
  end if;

  if exists (select 1 from public.space_members where user_id = auth.uid()) then
    raise exception 'already_member';
  end if;

  insert into public.space_members (space_id, user_id) values (v_space.id, auth.uid());
  return v_space;
end;
$$;

-- Prévia pública do convite: só o necessário para mostrar quem convidou.
create function public.invite_preview(p_code text)
returns table (display_name text, icon text, color text, is_full boolean)
language sql
stable
security definer
set search_path = ''
as $$
  select p.display_name, p.icon, p.color,
    (select count(*) from public.space_members m where m.space_id = s.id) >= 2
  from public.spaces s
  join public.profiles p on p.id = s.created_by
  where s.invite_code = upper(trim(p_code));
$$;

revoke execute on function public.create_space(text) from public, anon;
revoke execute on function public.join_space(text) from public, anon;
revoke execute on function public.invite_preview(text) from public, anon;
grant execute on function public.create_space(text) to authenticated;
grant execute on function public.join_space(text) to authenticated;
grant execute on function public.invite_preview(text) to authenticated;
