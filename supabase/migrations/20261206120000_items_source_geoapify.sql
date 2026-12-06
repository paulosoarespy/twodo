-- Busca de restaurantes pelo Geoapify: items.source passa a aceitar 'geoapify'.
alter table public.items drop constraint items_source_check;
alter table public.items
  add constraint items_source_check
  check (source in ('google', 'geoapify', 'tmdb', 'manual'));
