import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { InviteFlow } from "@/components/space/invite-flow";
import { toShape } from "@/lib/avatar-shapes";
import { guard } from "@/lib/redirect-if-needed";
import { authorColor } from "@/lib/theme";

export default async function ConvidarPage() {
  const { profile, members, userId, space } = await guard("/convidar");
  if (!space || members.some((m) => m.id !== userId)) redirect("/");
  const h = await headers();
  const origin = `${h.get("x-forwarded-proto") ?? "http"}://${h.get("x-forwarded-host") ?? h.get("host")}`;
  return (
    <InviteFlow
      url={`${origin}/convite/${space.invite_code}`}
      code={space.invite_code}
      me={{ shape: toShape(profile?.shape), color: authorColor(profile?.color) }}
    />
  );
}
