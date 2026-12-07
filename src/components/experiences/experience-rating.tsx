import { RateButton } from "@/components/ratings/rate-button";
import { RatingSummary } from "@/components/ratings/rating-summary";
import type { Member } from "@/lib/members";
import type { ExperienceRatingView } from "@/lib/experience-types";

type Props = {
  status: string;
  itemId: string;
  doneCount: number;
  ratings: ExperienceRatingView[];
  pendingAuthors: Member[];
  memberCount: number;
  userId?: string | null;
};

/** Nota da experiência: só depois de feita. */
export function ExperienceRating({ status, itemId, doneCount, ratings, pendingAuthors, memberCount, userId }: Props) {
  if (status !== "done")
    return <p className="text-sm text-muted-foreground">Marque como feito para dar nota</p>;
  return (
    <>
      <RatingSummary
        kind="experience"
        ratings={ratings}
        pendingAuthors={pendingAuthors}
        visitCount={doneCount}
        externalRating={null}
        memberCount={memberCount}
      />
      <RateButton
        kind="experience"
        itemId={itemId}
        visitCount={doneCount}
        mine={ratings.find((r) => r.author.id === userId)?.criteria}
      />
    </>
  );
}
