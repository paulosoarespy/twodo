import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { AvatarShape } from "@/lib/avatar-shapes";
import { DoorScene } from "./door-scene";

/** Card da Home enquanto o par não entrou: leva para a tela de convidar. */
export function InviteCard({ me }: { me: { shape: AvatarShape; color: string } }) {
  return (
    <Link href="/convidar" className="flex items-center gap-4 rounded-card bg-card p-4 shadow-soft">
      <DoorScene variant="waiting" me={me} size={72} />
      <span className="flex flex-1 flex-col">
        <span className="text-body-strong">Chamar seu par</span>
        <span className="text-small text-muted-foreground">O TwoDo é feito a dois.</span>
      </span>
      <ChevronRight className="size-5 text-muted-foreground" aria-hidden="true" />
    </Link>
  );
}
