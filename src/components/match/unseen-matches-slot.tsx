import { toShape } from "@/lib/avatar-shapes";
import type { ItemKind } from "@/lib/kind-path";
import { getUnseenMatches } from "@/lib/match";
import { getSessionState } from "@/lib/profile";
import { UnseenMatches } from "./unseen-matches";

/**
 * Busca os matches não vistos e mostra a comemoração. Fica num `Suspense` próprio
 * na Home e no Match, para não atrasar a primeira pintura.
 */
export async function UnseenMatchesSlot() {
  const [{ members, userId }, items] = await Promise.all([getSessionState(), getUnseenMatches()]);
  const me = members.find((m) => m.id === userId);
  const partner = members.find((m) => m.id !== userId);
  if (!me || !partner || items.length === 0) return null;
  const person = (m: typeof me) => ({ shape: toShape(m.shape), color: m.color ?? null });
  return (
    <UnseenMatches
      items={items.map((i) => ({ id: i.id, title: i.title, image_url: i.image_url, kind: i.kind as ItemKind }))}
      me={person(me)}
      partner={person(partner)}
    />
  );
}
