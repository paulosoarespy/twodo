-- 13: apagar a conta não apaga o conteúdo do espaço. O autor vira nulo ("ex-membro").
-- swipes continua em cascata: a chave primária é (item_id, author_id) e swipe de ex-membro não conta.

alter table public.items alter column created_by drop not null;
alter table public.items drop constraint items_created_by_fkey,
  add constraint items_created_by_fkey foreign key (created_by) references public.profiles (id) on delete set null;

alter table public.entries alter column author_id drop not null;
alter table public.entries drop constraint entries_author_id_fkey,
  add constraint entries_author_id_fkey foreign key (author_id) references public.profiles (id) on delete set null;

alter table public.ratings alter column author_id drop not null;
alter table public.ratings drop constraint ratings_author_id_fkey,
  add constraint ratings_author_id_fkey foreign key (author_id) references public.profiles (id) on delete set null;

alter table public.trips alter column created_by drop not null;
alter table public.trips drop constraint trips_created_by_fkey,
  add constraint trips_created_by_fkey foreign key (created_by) references public.profiles (id) on delete set null;

alter table public.trip_items alter column added_by drop not null;
alter table public.trip_items drop constraint trip_items_added_by_fkey,
  add constraint trip_items_added_by_fkey foreign key (added_by) references public.profiles (id) on delete set null;

alter table public.trip_contributions alter column author_id drop not null;
alter table public.trip_contributions drop constraint trip_contributions_author_id_fkey,
  add constraint trip_contributions_author_id_fkey foreign key (author_id) references public.profiles (id) on delete set null;

-- O "set null" é um UPDATE: a nota não pode ser revalidada nessa hora
-- (o item pode ter voltado para "quero" ou perdido visitas desde então).
drop trigger ratings_validate on public.ratings;
create trigger ratings_validate
  before insert on public.ratings
  for each row execute function public.ratings_validate();
create trigger ratings_validate_update
  before update on public.ratings
  for each row when (new.author_id is not null or old.author_id is null)
  execute function public.ratings_validate();
