import type { ProgressAction, ProgressState } from "@/types/progress";

export const idleProgress: ProgressState = {
  status: "idle",
  stages: [],
  current: 0,
  percent: null,
  error: null,
  canRetry: false,
};

/** Progress only moves on real events. Nothing here runs on a timer. */
export function progressReducer(
  state: ProgressState,
  action: ProgressAction
): ProgressState {
  if (action.type === "reset") return idleProgress;
  if (action.type === "start") {
    return { ...idleProgress, status: "running", stages: action.stages };
  }
  // Ignore events that arrive after the operation has ended.
  if (state.status !== "running") return state;

  switch (action.type) {
    case "stage": {
      const next = state.stages.findIndex((stage) => stage.id === action.id);
      return next > state.current
        ? { ...state, current: next, percent: null }
        : state;
    }
    case "percent": {
      const percent = Math.floor(action.percent);
      // A full bar would read as "finished" while later stages still run.
      return { ...state, percent: percent < 100 ? Math.max(percent, 0) : null };
    }
    case "succeed":
      return {
        ...state,
        status: "success",
        current: state.stages.length,
        percent: null,
      };
    case "fail":
      return {
        ...state,
        status: "error",
        percent: null,
        error: action.error,
        canRetry: action.canRetry,
      };
  }
}
