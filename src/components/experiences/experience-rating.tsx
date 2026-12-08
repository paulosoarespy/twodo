import { RateButton } from "@/components/ratings/rate-button";
import { CoupleScore, coupleScoreProps } from "@/components/kit/couple-score";
import type { Member } from "@/lib/members";
import type { ExperienceRatingView } from "@/lib/experience-types";

type Props = {
  status: string;
  itemId: string;
  doneCount: number;
  ratings: ExperienceRatingView[];
  pendingAuthors: Member[];
  members: Member[];
  userId?: string | null;
};

/** Nota da experiência: só depois de feita. */
export function ExperienceRating({
  status,
  itemId,
  doneCount,
  ratings,
  pendingAuthors,
  members,
  userId,
}: Props) {
  if (status !== "done")
    return (
      <p className="text-body px-5 text-muted-foreground">
        Marque como feito para dar nota
      </p>
    );
  return (
    <>
      <CoupleScore
        {...coupleScoreProps(ratings, pendingAuthors, members, doneCount)}
      />
      <div className="px-5">
        <RateButton
          kind="experience"
          itemId={itemId}
          visitCount={doneCount}
          mine={ratings.find((r) => r.author.id === userId)?.criteria}
        />
      </div>
    </>
  );
}
