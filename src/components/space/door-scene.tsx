import { ShapePaths } from "@/components/brand/avatar";
import type { AvatarShape } from "@/lib/avatar-shapes";
import { cn } from "@/lib/utils";

type Person = { shape: AvatarShape; color: string };

/**
 * Cena da porta (Figma "Cena · porta" 79:778, viewBox 300).
 * Porta, chão e brilhos são fixos; os personagens pintam com `currentColor` (a cor de cada pessoa).
 */
export function DoorScene({
  variant,
  me,
  partner,
  size = 240,
  className,
}: {
  variant: "waiting" | "together";
  me: Person;
  partner?: Person;
  size?: number;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 300 300" width={size} height={size} fill="none" aria-hidden="true" className={cn("shrink-0", className)}>
      <ellipse cx="150" cy="160" rx="150" ry="130" fill="#EFECE8" />
      <path d="M110 125C110 83.579 143.579 50 185 50C226.421 50 260 83.579 260 125V270H110V125Z" fill="#38302B" />
      <svg x="96" y="140" width="96" height="96" viewBox="0 0 500 500" style={{ color: me.color }}>
        <ShapePaths shape={me.shape} color="currentColor" expression="feliz" />
      </svg>
      {variant === "together" && partner ? (
        <svg x="170" y="158" width="84" height="84" viewBox="0 0 500 500" style={{ color: partner.color }}>
          <ShapePaths shape={partner.shape} color="currentColor" expression="feliz" />
        </svg>
      ) : (
        <circle
          data-testid="lugar-do-par"
          cx="212"
          cy="200"
          r="42"
          stroke="white"
          strokeOpacity="0.7"
          strokeWidth="3"
          strokeDasharray="6 6"
        />
      )}
      <circle cx="105" cy="170" r="5" fill="#8C5900" />
      <rect x="40" y="268" width="220" height="10" rx="5" fill="#111114" fillOpacity="0.08" />
      <path d="M51 40L53.722 48.278L62 51L53.722 53.722L51 62L48.278 53.722L40 51L48.278 48.278L51 40Z" fill="#F5B500" />
      <path d="M276 96L277.98 102.02L284 104L277.98 105.98L276 112L274.02 105.98L268 104L274.02 102.02L276 96Z" fill="#F5B500" />
      <path d="M52 90C52 67.909 69.909 50 92 50H116C119.314 50 122 52.686 122 56V272H56C53.791 272 52 270.209 52 268V90Z" fill="#F5B500" />
      <path d="M256 20L257.485 24.515L262 26L257.485 27.485L256 32L254.515 27.485L250 26L254.515 24.515L256 20Z" fill="#F5B500" />
    </svg>
  );
}
