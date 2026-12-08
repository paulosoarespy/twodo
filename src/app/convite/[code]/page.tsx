import Link from "next/link";
import type { CSSProperties } from "react";
import { Suspense } from "react";
import { DoorScene } from "@/components/space/door-scene";
import { InviteMessage } from "@/components/space/invite-message";
import { AcceptInviteButton } from "@/components/space/space-forms";
import { toShape } from "@/lib/avatar-shapes";
import { normalizeInviteCode } from "@/lib/invite-code";
import { guard } from "@/lib/redirect-if-needed";
import { createClient } from "@/lib/supabase/server";
import { authorColor, userThemeStyle } from "@/lib/theme";

async function Invite({ params }: PageProps<"/convite/[code]">) {
  const { code } = await params;
  const state = await guard(`/convite/${code}`);

  if (state.hasSpace) {
    const own = state.space?.invite_code === normalizeInviteCode(code);
    return <InviteMessage kind={own ? "own" : "member"} />;
  }

  const supabase = await createClient();
  const { data } = await supabase.rpc("invite_preview", { p_code: normalizeInviteCode(code) });
  const inviter = data?.[0];

  if (!inviter) return <InviteMessage kind="not_found" />;
  if (inviter.is_full) return <InviteMessage kind="full" />;

  // A página toma a cor de quem convidou.
  return (
    <div style={userThemeStyle(inviter.color) as CSSProperties} className="flex flex-1 flex-col items-center gap-6 text-center">
      <DoorScene variant="waiting" me={{ shape: toShape(inviter.shape), color: authorColor(inviter.color) }} size={260} />
      <div className="flex flex-col gap-2">
        <h1 className="text-title-1">{inviter.display_name} te chamou</h1>
        <p className="text-body text-muted-foreground">
          Entre no espaço de vocês para montar juntos a lista de filmes, restaurantes, experiências e viagens.
        </p>
      </div>
      <div className="mt-auto flex w-full flex-col items-center gap-2">
        <AcceptInviteButton code={code} />
        <Link href="/espaco" className="h-11 content-center text-body-strong text-muted-foreground">
          Agora não
        </Link>
      </div>
    </div>
  );
}

export default function InvitePage(props: PageProps<"/convite/[code]">) {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col justify-center gap-6 px-5 pt-[calc(env(safe-area-inset-top)+24px)] pb-[calc(env(safe-area-inset-bottom)+24px)]">
      <Suspense>
        <Invite {...props} />
      </Suspense>
    </main>
  );
}
