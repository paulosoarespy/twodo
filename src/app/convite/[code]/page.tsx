import { Avatar } from "@/components/brand/avatar";
import { toShape } from "@/lib/avatar-shapes";
import { authorColor } from "@/lib/theme";
import Link from "next/link";
import { Suspense } from "react";
import { AcceptInviteButton } from "@/components/space/space-forms";
import { buttonVariants } from "@/components/ui/button";
import { guard } from "@/lib/redirect-if-needed";
import { createClient } from "@/lib/supabase/server";

async function Invite({ params }: PageProps<"/convite/[code]">) {
  const { code } = await params;
  const state = await guard(`/convite/${code}`);

  if (state.hasSpace) {
    const own = state.space?.invite_code === code.trim().toUpperCase();
    return (
      <Message
        text={own ? "Este é o seu espaço." : "Você já participa de um espaço"}
        action={<Link href="/" className={buttonVariants()}>
            Ir para o início
          </Link>}
      />
    );
  }

  const supabase = await createClient();
  const { data } = await supabase.rpc("invite_preview", { p_code: code });
  const inviter = data?.[0];

  if (!inviter) return <Message text="Convite não encontrado" action={<BackToSpace />} />;
  if (inviter.is_full) return <Message text="Este espaço já está completo" action={<BackToSpace />} />;

  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <Avatar shape={toShape(inviter.shape)} color={authorColor(inviter.color)} size={64} />
      <p className="text-lg">
        <strong>{inviter.display_name}</strong> convidou você para dividir um TwoDo.
      </p>
      <AcceptInviteButton code={code} />
    </div>
  );
}

function Message({ text, action }: { text: string; action: React.ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <p className="text-lg">{text}</p>
      {action}
    </div>
  );
}

function BackToSpace() {
  return (
    <Link href="/espaco" className={buttonVariants({ variant: "outline" })}>
      Criar meu espaço
    </Link>
  );
}

export default function InvitePage(props: PageProps<"/convite/[code]">) {
  return (
    <main className="flex min-h-full flex-1 flex-col items-center justify-center gap-6 p-8">
      <Suspense>
        <Invite {...props} />
      </Suspense>
    </main>
  );
}
