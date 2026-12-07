-- 10: hospedagem escolhida entre as sugestões do destino (hotel não vira item).
alter table public.trips
  add column lodging_name text check (char_length(lodging_name) <= 120),
  add column lodging_url text check (char_length(lodging_url) <= 500);
