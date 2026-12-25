export interface ProgressStage {
  id: string;
  /** Short name in the stage list. */
  label: string;
  /** What is happening while this stage runs. */
  message: string;
}

export type ProgressStatus = "idle" | "running" | "success" | "error";

export interface ProgressState {
  status: ProgressStatus;
  stages: ProgressStage[];
  /** Index of the running stage. Earlier stages are complete. */
  current: number;
  /** Measured completion of the running stage. Null if not measurable. */
  percent: number | null;
  error: string | null;
  canRetry: boolean;
}

export type ProgressAction =
  | { type: "start"; stages: ProgressStage[] }
  | { type: "stage"; id: string }
  | { type: "percent"; percent: number }
  | { type: "succeed" }
  | { type: "fail"; error: string; canRetry: boolean }
  | { type: "reset" };
