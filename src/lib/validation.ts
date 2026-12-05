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

const optionalText = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .optional()
    .transform((v) => (v ? v : null));

export const manualRestaurantSchema = z.object({
  title: z.string().trim().min(1, "Dê um nome ao restaurante.").max(120, "Use até 120 caracteres."),
  address: optionalText(200),
  category: optionalText(60),
});
