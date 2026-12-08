import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";

type Kind = "not_found" | "full" | "own" | "member";

const TEXT: Record<Kind, string> = {
  not_found: "Convite não encontrado",
  full: "Este espaço já está completo",
  own: "Este é o seu espaço.",
  member: "Você já participa de um espaço",
};

/** Estados do convite que não são "te chamou": mesmo texto de antes, visual v2. */
export function InviteMessage({ kind }: { kind: Kind }) {
  const home = kind === "own" || kind === "member";
  return (
    <div className="flex flex-col items-center gap-6 rounded-card bg-card p-6 text-center shadow-soft">
      <p className="text-title-3">{TEXT[kind]}</p>
      <Link href={home ? "/" : "/espaco"} className={buttonVariants({ variant: home ? "default" : "secondary", className: "w-full" })}>
        {home ? "Ir para o início" : "Criar meu espaço"}
      </Link>
    </div>
  );
}
