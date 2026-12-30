import type { ScoreThresholds, ScoreTone } from "@/types/ats-score";
import { landingStrings } from "./strings";

export const ATS_THRESHOLDS: ScoreThresholds = { good: 75, average: 50 };
export const JOB_MATCH_THRESHOLDS: ScoreThresholds = { good: 70, average: 40 };

const toVerdicts = (strings: {
  good: string;
  average: string;
  poor: string;
}): Record<ScoreTone, string> => ({
  success: strings.good,
  warning: strings.average,
  error: strings.poor,
});

export const ATS_VERDICTS = toVerdicts(landingStrings.atsScore);
export const JOB_MATCH_VERDICTS = toVerdicts(landingStrings.jobMatch);

export function getScoreTone(
  score: number,
  thresholds: ScoreThresholds
): ScoreTone {
  if (score >= thresholds.good) return "success";
  return score >= thresholds.average ? "warning" : "error";
}
