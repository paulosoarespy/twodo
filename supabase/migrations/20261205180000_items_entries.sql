-- 03a: itens (restaurantes, filmes, experiências), registros (visitas) e fotos.

create table public.items (
  id uuid primary key default gen_random_uuid(),
  space_id uuid not null references public.spaces (id) on delete cascade,
  kind text not null check (kind in ('restaurant', 'movie', 'experience')),
  status text not null default 'want' check (status in ('want', 'done')),
  favorite boolean not null default false,
  rewatch boolean not null default false,
  source text not null check (source in ('google', 'tmdb', 'manual')),
  external_id text,
  title text not null check (char_length(trim(title)) between 1 and 120),
  image_url text,
  metadata jsonb not null default '{}'::jsonb,
  tags text[] not null default '{}',
  created_by uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (space_id, kind, source, external_id)
);

create index items_space_kind_status on public.items (space_id, kind, status);

create table public.entries (
  id uuid primary key default gen_random_uuid(),
  item_id uuid not null references public.items (id) on delete cascade,
  space_id uuid not null references public.spaces (id) on delete cascade,
  date date not null default current_date,
  author_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  note text check (char_length(note) <= 1000),
  dish text check (char_length(dish) <= 120),
  negative boolean not null default false,
  photo_path text,
  created_at timestamptz not null default now()
);

create index entries_item on public.entries (item_id, date desc);

-- space_id da visita vem sempre do item.
create function public.entries_set_space()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  select space_id into new.space_id from public.items where id = new.item_id;
  if new.space_id is null then
    raise exception 'item_not_found';
  end if;
  return new;
end;
$$;

create trigger entries_set_space
  before insert on public.entries
  for each row execute function public.entries_set_space();

-- Primeira visita leva o item para "done".
create function public.entries_mark_done()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.items set status = 'done', updated_at = now()
  where id = new.item_id and status = 'want';
  return new;
end;
$$;

create trigger entries_mark_done
  after insert on public.entries
  for each row execute function public.entries_mark_done();

create function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger items_touch before update on public.items
  for each row execute function public.touch_updated_at();

create view public.item_stats
with (security_invoker = true) as
  select i.id as item_id, count(e.id)::int as visit_count, max(e.date) as last_visit
  from public.items i
  left join public.entries e on e.item_id = i.id
  group by i.id;

-- RLS ----------------------------------------------------------------------
alter table public.items enable row level security;
alter table public.entries enable row level security;

create policy "membros veem itens" on public.items
  for select to authenticated using (public.is_space_member(space_id));
create policy "membros criam itens" on public.items
  for insert to authenticated
  with check (public.is_space_member(space_id) and created_by = auth.uid());
create policy "membros editam itens" on public.items
  for update to authenticated
  using (public.is_space_member(space_id))
  with check (public.is_space_member(space_id));
create policy "membros apagam itens" on public.items
  for delete to authenticated using (public.is_space_member(space_id));

create policy "membros veem registros" on public.entries
  for select to authenticated using (public.is_space_member(space_id));
create policy "membros criam registros" on public.entries
  for insert to authenticated
  with check (public.is_space_member(space_id) and author_id = auth.uid());
create policy "autor edita registro" on public.entries
  for update to authenticated
  using (author_id = auth.uid() and public.is_space_member(space_id))
  with check (author_id = auth.uid() and public.is_space_member(space_id));
create policy "autor apaga registro" on public.entries
  for delete to authenticated
  using (author_id = auth.uid() and public.is_space_member(space_id));

-- Storage: bucket privado de fotos, pasta = space_id -----------------------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('photos', 'photos', false, 5242880,
  array['image/jpeg', 'image/png', 'image/webp', 'image/heic'])
on conflict (id) do nothing;

create function public.photo_space_id(p_name text)
returns uuid
language plpgsql
immutable
set search_path = ''
as $$
begin
  return (storage.foldername(p_name))[1]::uuid;
exception when others then
  return null;
end;
$$;

create policy "membros veem fotos" on storage.objects
  for select to authenticated
  using (bucket_id = 'photos' and public.is_space_member(public.photo_space_id(name)));
create policy "membros sobem fotos" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'photos' and public.is_space_member(public.photo_space_id(name)));
create policy "membros apagam fotos" on storage.objects
  for delete to authenticated
  using (bucket_id = 'photos' and public.is_space_member(public.photo_space_id(name)));
