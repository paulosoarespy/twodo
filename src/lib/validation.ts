import { z } from "zod";
import { PALETTE } from "@/lib/theme";

export const ICONS = ["🦊", "🐻", "🐼", "🐸", "🐙", "🦄", "🐝", "🌻", "🍕", "🎬", "✈️", "⭐"] as const;

export const onboardingSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(1, "Escolha um nome.")
    .max(30, "Use até 30 caracteres."),
  icon: z.enum(ICONS, { error: "Escolha um ícone." }),
  color: z.enum(PALETTE, { error: "Escolha uma cor." }),
});

export type OnboardingInput = z.infer<typeof onboardingSchema>;
