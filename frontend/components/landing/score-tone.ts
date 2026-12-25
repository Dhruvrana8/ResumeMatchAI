import type { ScoreThresholds, ScoreTone } from "@/types/ats-score";

export const ATS_THRESHOLDS: ScoreThresholds = { good: 75, average: 50 };
export const JOB_MATCH_THRESHOLDS: ScoreThresholds = { good: 70, average: 40 };

export function getScoreTone(
  score: number,
  thresholds: ScoreThresholds
): ScoreTone {
  if (score >= thresholds.good) return "success";
  return score >= thresholds.average ? "warning" : "error";
}
