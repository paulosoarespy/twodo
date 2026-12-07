-- 04-branding, parte 2. Aplicar SÓ depois do merge da 04-branding:
-- a versão anterior do app ainda lê profiles.icon e ainda oferece as cores antigas.

-- Repete a troca de cores: quem fez onboarding entre a parte 1 e o merge
-- pode ter gravado uma cor da paleta antiga.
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
  else upper(color)
end
where color is not null;

-- O emoji do perfil foi substituído pela forma do personagem (profiles.shape).
alter table public.profiles drop column icon;
