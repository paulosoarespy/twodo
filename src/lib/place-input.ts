import { z } from "zod";

/** Nome de foto do Places: places/<id>/photos/<id>, sem `..`, `?` ou `#`. */
export const PHOTO_NAME_RE = /^places\/[A-Za-z0-9_-]+\/photos\/[A-Za-z0-9_-]+$/;

const GOOGLE_MAPS_HOSTS = ["maps.google.com", "www.google.com", "google.com", "maps.app.goo.gl"];

const mapsUrl = z
  .string()
  .nullable()
  .refine((v) => {
    if (v === null) return true;
    try {
      const u = new URL(v);
      return u.protocol === "https:" && GOOGLE_MAPS_HOSTS.includes(u.hostname);
    } catch {
      return false;
    }
  });

const num = z.number().finite().nullable();
const text = (max: number) => z.string().max(max).nullable();

/**
 * PlaceResult recebido do cliente pela Server Action `addPlace`.
 * Argumentos de action são controlados pelo cliente: só aceita o que o proxy produziria.
 */
export const placeInputSchema = z
  .object({
    source: z.enum(["google", "geoapify"]),
    external_id: z.string().regex(/^[A-Za-z0-9_-]{1,300}$/),
    title: z.string().trim().min(1).max(500).transform((t) => t.slice(0, 120)),
    image_url: z.string().nullable(),
    metadata: z.object({
      address: text(300),
      google_rating: num,
      google_ratings_count: num,
      category: text(100),
      maps_url: mapsUrl,
      lat: num,
      lng: num,
      photo_name: z.string().regex(PHOTO_NAME_RE).nullable(),
    }),
  })
  .refine(
    (p) =>
      p.image_url ===
      (p.metadata.photo_name
        ? `/api/places/photo?name=${encodeURIComponent(p.metadata.photo_name)}`
        : null),
    { path: ["image_url"] },
  )
  .refine((p) => p.source !== "geoapify" || (p.image_url === null && p.metadata.photo_name === null), {
    path: ["image_url"],
  });
