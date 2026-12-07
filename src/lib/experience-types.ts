import type { Member } from "@/lib/members";
import type { MovieCriteria } from "@/lib/ratings";

export type ExperienceMeta = { place?: string | null; link?: string | null };
export type ExperienceRatingView = { author: Member; criteria: MovieCriteria; updated_at: string };
