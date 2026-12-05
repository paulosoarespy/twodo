import { cn } from "@/lib/utils";

type Props = {
  /** Cores dos dois membros; sem cor, o ponto usa a cor primária ou cinza. */
  colors?: [string | null | undefined, string | null | undefined];
  className?: string;
};

/** Símbolo do TwoDo: dois pontos lado a lado, um para cada membro. */
export function Logo({ colors, className }: Props) {
  const [first, second] = colors ?? [];
  return (
    <div className={cn("flex gap-2", className)} aria-hidden="true">
      <span
        className="size-5 rounded-full bg-primary"
        style={first ? { backgroundColor: first } : undefined}
      />
      <span
        className="size-5 rounded-full bg-muted-foreground/30"
        style={second ? { backgroundColor: second } : undefined}
      />
    </div>
  );
}
