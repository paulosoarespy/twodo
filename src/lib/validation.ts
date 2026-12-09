import { z } from "zod";
import { GOOGLE_RATING_ERROR, parseGoogleRating } from "@/lib/google-rating";
import { SHAPES_LIST } from "@/lib/avatar-shapes";
import { PALETTE } from "@/lib/theme";

export const onboardingSchema = z.object({
  display_name: z
    .string()
    .trim()
    .min(1, "Escolha um nome.")
    .max(30, "Use até 30 caracteres."),
  shape: z.enum(SHAPES_LIST as [string, ...string[]], { error: "Escolha um personagem." }),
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
  google_rating: z
    .string()
    .optional()
    .transform((v, ctx) => {
      const r = parseGoogleRating(v ?? "");
      if (r === "invalid") {
        ctx.addIssue({ code: "custom", message: GOOGLE_RATING_ERROR });
        return z.NEVER;
      }
      return r;
    }),
});

/** `today` em AAAA-MM-DD; a data da visita não pode passar dele. */
export function entrySchema(today: string) {
  return z.object({
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha a data.")
      .refine((d) => d <= today, "A data não pode ser no futuro"),
    dish: optionalText(120),
    note: optionalText(1000),
    negative: z.boolean(),
  });
}

/** Visita: só data e ponto negativo (comentário e fotos vêm à parte). */
export function visitSchema(today: string) {
  return z.object({
    date: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/, "Escolha a data.")
      .refine((d) => d <= today, "A data não pode ser no futuro"),
    negative: z.boolean(),
  });
}

/** Comentário de uma pessoa na visita. Vazio apaga. */
export const entryNoteSchema = z.object({
  note: z.string().trim().max(1000, "Use até 1000 caracteres no comentário.").default(""),
  dish: z.string().trim().max(120, "Use até 120 caracteres no prato.").default(""),
});

export const manualMovieSchema = z.object({
  title: z.string().trim().min(1, "Dê um nome ao filme.").max(120, "Use até 120 caracteres."),
  year: z
    .string()
    .trim()
    .optional()
    .transform((v, ctx) => {
      if (!v) return null;
      const n = Number(v);
      const max = new Date().getFullYear() + 2;
      if (!Number.isInteger(n) || n < 1888 || n > max) {
        ctx.addIssue({ code: "custom", message: `Ano entre 1888 e ${max}.` });
        return z.NEVER;
      }
      return n;
    }),
});

const optionalField = (max: number, message: string) =>
  z
    .string()
    .trim()
    .max(max, message)
    .optional()
    .transform((v) => (v ? v : null));

export const experienceSchema = z.object({
  title: z.string().trim().min(1, "Dê um nome à experiência.").max(120, "Use até 120 caracteres."),
  place: optionalField(120, "Use até 120 caracteres no local."),
  link: optionalField(500, "Link inválido.").refine(
    (v) => v == null || (/^https?:\/\//i.test(v) && URL.canParse(v)),
    "Link inválido.",
  ),
});
