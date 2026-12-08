/** Caminho da foto de perfil no bucket "avatars": uma por pessoa, na pasta dela. */
export function ownAvatarPath(userId: string): string {
  return `${userId}/avatar.webp`;
}

const GOOGLE_HOSTS = /^lh\d\.googleusercontent\.com$/;

/** Só a própria foto no bucket público "avatars" ou a foto do Google, sempre em https. */
export function isAllowedAvatarUrl(url: string, userId: string, supabaseUrl: string): boolean {
  let u: URL;
  try {
    u = new URL(url);
  } catch {
    return false;
  }
  if (u.protocol !== "https:") return false;
  if (GOOGLE_HOSTS.test(u.hostname)) return true;
  const base = new URL(supabaseUrl);
  return u.host === base.host && u.pathname === `/storage/v1/object/public/avatars/${ownAvatarPath(userId)}`;
}
