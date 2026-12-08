import type { ReactNode } from "react";
import { Avatar } from "@/components/brand/avatar";
import type { AvatarShape } from "@/lib/avatar-shapes";

/** Estado vazio carinhoso: personagem do usuário, título, frase e ação. */
export function EmptyState({
  title,
  text,
  action,
  shape = "hexagono",
}: {
  title: string;
  text: string;
  action?: ReactNode;
  shape?: AvatarShape;
}) {
  return (
    <div className="mx-5 flex flex-col items-center gap-3 rounded-card bg-card px-6 py-10 text-center shadow-soft">
      <Avatar shape={shape} color="var(--primary)" size={96} />
      <h2 className="text-title-3">{title}</h2>
      <p className="text-body text-muted-foreground">{text}</p>
      {action && <div className="pt-2">{action}</div>}
    </div>
  );
}
