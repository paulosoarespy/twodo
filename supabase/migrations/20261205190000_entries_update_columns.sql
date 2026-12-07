-- Visita não muda de item nem de espaço depois de criada:
-- o autor só edita data, prato, comentário e o marcador de ponto negativo.
revoke update on public.entries from authenticated, anon;
grant update (date, dish, note, negative) on public.entries to authenticated;
