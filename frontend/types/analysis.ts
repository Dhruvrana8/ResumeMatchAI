export type AnalysisMode = "resume_ats" | "resume_vs_jd";

/** One line of the /ats_score/analyze/stream response. */
export type AnalysisEvent =
  | { type: "stage"; stage: string }
  | { type: "ping" }
  | { type: "result"; result: unknown }
  | { type: "error"; status: number; detail: string };

export interface AnalysisCallbacks {
  onUploadPercent?: (percent: number) => void;
  onStage?: (stage: string) => void;
  signal?: AbortSignal;
}
