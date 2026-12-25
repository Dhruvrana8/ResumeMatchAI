"use client";

import { useCallback, useEffect, useReducer, useRef } from "react";
import { analysisStages } from "@/components/landing/analysis-stages";
import { ApiClient, ApiError } from "@/lib/api";
import { idleProgress, progressReducer } from "@/lib/progress";
import { apiStrings } from "@/lib/strings";
import type { AnalysisMode } from "@/types/analysis";

/** Runs one resume analysis at a time and tracks its real progress. */
export function useResumeAnalysis() {
  const [progress, dispatch] = useReducer(progressReducer, idleProgress);
  const active = useRef<AbortController | null>(null);

  useEffect(() => () => active.current?.abort(), []);

  /** Resolves to null if the analysis failed or one is already running. */
  const analyze = useCallback(
    async (file: File, jobDescription: string | null, mode: AnalysisMode) => {
      if (active.current) return null;
      const controller = new AbortController();
      active.current = controller;
      dispatch({ type: "start", stages: analysisStages[mode] });

      try {
        const results = await ApiClient.analyzeResume(
          file,
          jobDescription,
          mode,
          {
            signal: controller.signal,
            onUploadPercent: (percent) =>
              dispatch({ type: "percent", percent }),
            onStage: (id) => dispatch({ type: "stage", id }),
          }
        );
        dispatch({ type: "succeed" });
        return results;
      } catch (error) {
        if (controller.signal.aborted) return null;
        console.error("Analysis failed:", error);
        const known = error instanceof ApiError;
        dispatch({
          type: "fail",
          error: known ? error.message : apiStrings.analysisFailed,
          canRetry: known ? error.canRetry : true,
        });
        return null;
      } finally {
        active.current = null;
      }
    },
    []
  );

  const reset = useCallback(() => {
    if (!active.current) dispatch({ type: "reset" });
  }, []);

  return { progress, analyze, reset };
}
