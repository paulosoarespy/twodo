import { ChevronLeft } from "lucide-react";
import { Suspense } from "react";
import { GlassIconLink } from "@/components/kit/glass-icon-link";
import { Steps } from "@/components/onboarding/steps";
import { DoorScene } from "@/components/space/door-scene";
import { CreateSpaceForm, HaveCodeOption, JoinSpaceForm } from "@/components/space/space-forms";
import { toShape } from "@/lib/avatar-shapes";
import { guard } from "@/lib/redirect-if-needed";
import { authorColor } from "@/lib/theme";

async function Space({ searchParams }: PageProps<"/espaco">) {
  const { profile } = await guard("/espaco");
  const { codigo } = await searchParams;

  if (codigo) {
    return (
      <>
        <GlassIconLink href="/espaco" label="Voltar" icon={ChevronLeft} />
        <h1 className="text-title-1">Qual é o código?</h1>
        <JoinSpaceForm />
      </>
    );
  }

  return (
    <>
      <Steps current={2} total={2} />
      <h1 className="text-title-1">Seu espaço a dois</h1>
      <DoorScene
        variant="waiting"
        me={{ shape: toShape(profile?.shape), color: authorColor(profile?.color) }}
        size={220}
        className="self-center"
      />
      <div className="flex flex-col gap-3">
        <CreateSpaceForm />
        <HaveCodeOption />
      </div>
    </>
  );
}

export default function SpacePage(props: PageProps<"/espaco">) {
  return (
    <main className="mx-auto flex min-h-full w-full max-w-md flex-1 flex-col gap-6 px-5 pt-[calc(env(safe-area-inset-top)+24px)] pb-[calc(env(safe-area-inset-bottom)+24px)]">
      <Suspense>
        <Space {...props} />
      </Suspense>
    </main>
  );
}
