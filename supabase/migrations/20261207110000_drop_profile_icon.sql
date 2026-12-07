-- 04-branding: o emoji do perfil foi substituído pela forma do personagem (profiles.shape).
-- Aplicar SÓ depois do merge da 04-branding: a versão anterior do app ainda lê profiles.icon.
alter table public.profiles drop column icon;
