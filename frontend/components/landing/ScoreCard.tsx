import { CircleAlert, CircleCheck, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import type { ScoreTone } from "@/types/ats-score";
import { landingStrings } from "./strings";

const TONES = {
  success: { ring: "text-success", Icon: CircleCheck },
  warning: { ring: "text-warning", Icon: TriangleAlert },
  error: { ring: "text-destructive", Icon: CircleAlert },
} as const;

// A circle with a circumference of 100, so a dash length equals a percentage.
const RING =
  "M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831";

interface ScoreCardProps {
  title: string;
  score: number;
  tone: ScoreTone;
  verdict: string;
}

export function ScoreCard({ title, score, tone, verdict }: ScoreCardProps) {
  const { ring, Icon } = TONES[tone];

  return (
    <section className="flex h-full flex-col items-center justify-center rounded-xl border bg-card p-6 text-center shadow-xs">
      <h3 className="type-card-title">{title}</h3>
      <div className="relative my-5 size-44">
        <svg
          className="size-full"
          viewBox="0 0 36 36"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          aria-hidden="true"
        >
          <path className="text-muted" d={RING} />
          {score > 0 && (
            <path
              className={ring}
              d={RING}
              strokeDasharray={`${score}, 100`}
              strokeLinecap="round"
            />
          )}
        </svg>
        <p className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="type-score">{score}</span>{" "}
          <span className="type-caption mt-1 text-muted-foreground">
            {landingStrings.atsScore.outOf}
          </span>
        </p>
      </div>
      <Badge variant={tone} className="px-2.5 py-1 text-sm">
        <Icon aria-hidden="true" />
        {verdict}
      </Badge>
      <p className="type-caption mt-4 max-w-56 text-muted-foreground">
        {landingStrings.estimateNote}
      </p>
    </section>
  );
}
