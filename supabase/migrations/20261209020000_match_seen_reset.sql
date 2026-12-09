-- 14b (revisão): quando alguém sai do espaço, todos os matches dali se desfazem
-- (o swipe de quem saiu é apagado). O "já vi" também precisa sumir, senão quem fica
-- nunca recebe o "Deu match!" com a próxima pessoa no mesmo item.
create function public.space_members_reset_seen()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.match_seen where space_id = old.space_id;
  return null;
end;
$$;

create trigger space_members_reset_seen
  after delete on public.space_members
  for each row execute function public.space_members_reset_seen();

-- Linhas que já ficaram de quem não é mais membro.
delete from public.match_seen ms
where not exists (
  select 1 from public.space_members m
  where m.space_id = ms.space_id and m.user_id = ms.user_id
);
