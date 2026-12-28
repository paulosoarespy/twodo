import type { Member } from "@/lib/members";
import type { SingleScore } from "@/lib/ratings";

export type ExperienceMeta = { place?: string | null; link?: string | null };
export type ExperienceRatingView = { author: Member; criteria: SingleScore; updated_at: string };
