-- 11 (parte 2): perfil que sumiu trava o onboarding.
-- O perfil só nasce pelo trigger do cadastro; se a linha for apagada, a conta nunca mais ganha outra.

-- Recria o perfil vazio de toda conta sem perfil (o onboarding preenche).
insert into public.profiles (id)
select u.id
from auth.users u
left join public.profiles p on p.id = u.id
where p.id is null;

-- Daqui em diante o próprio usuário pode recriar o seu (só o seu).
create policy "criar o próprio perfil" on public.profiles
  for insert to authenticated
  with check (id = auth.uid());
