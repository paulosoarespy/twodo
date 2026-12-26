import { Suspense } from "react";
import { LargeTitle } from "@/components/kit/large-title";
import { ListGroup } from "@/components/kit/list-group";
import { OnboardingForm } from "@/components/onboarding/onboarding-form";
import { AccountSection } from "@/components/settings/account-section";
import { AvatarPicker } from "@/components/settings/avatar-picker";
import { SpaceSection } from "@/components/settings/space-section";
import { UpdateSection } from "@/components/update/update-section";
import { toShape } from "@/lib/avatar-shapes";
import { guard } from "@/lib/redirect-if-needed";
import { createClient } from "@/lib/supabase/server";
import { authorColor } from "@/lib/theme";

async function Settings() {
  const [{ profile, members, userId, space }, supabase] = await Promise.all([guard("/configuracoes"), createClient()]);
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  const meta = (claims?.user_metadata ?? {}) as { avatar_url?: string; picture?: string };
  const googleUrl = meta.avatar_url ?? meta.picture ?? null;
  const shape = toShape(profile?.shape);

  return (
    <div className="flex flex-col gap-9 pb-32">
      <UpdateSection />
      <ListGroup label="Perfil">
        <li className="flex flex-col gap-8 p-5">
          <AvatarPicker
            userId={userId!}
            shape={shape}
            color={authorColor(profile?.color)}
            kind={profile?.avatar_kind === "photo" ? "photo" : "shape"}
            url={profile?.avatar_url ?? null}
            googleUrl={googleUrl?.startsWith("https://") ? googleUrl : null}
          />
          <OnboardingForm
            next="/configuracoes"
            mode="profile"
            initial={{ display_name: profile?.display_name ?? null, shape, color: profile?.color ?? null }}
          />
        </li>
      </ListGroup>
      <AccountSection email={(claims?.email as string | undefined) ?? null} />
      {space && <SpaceSection members={members} viewerId={userId!} ownerId={space.created_by} />}
    </div>
  );
}

export default function ConfiguracoesPage() {
  return (
    <main className="flex flex-col gap-6">
      <LargeTitle title="Ajustes" />
      <Suspense>
        <Settings />
      </Suspense>
    </main>
  );
}
