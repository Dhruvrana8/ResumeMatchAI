import type { AnalysisMode } from "@/types/analysis";
import type { ProgressStage } from "@/types/progress";
import { landingStrings } from "./strings";

const { stages } = landingStrings.progress;

/**
 * Stages in the order the backend runs them. Except for "uploading", each id
 * is a `Stage` in backend/ats_score/progress.py.
 */
export const analysisStages: Record<AnalysisMode, ProgressStage[]> = {
  resume_ats: [
    { id: "uploading", ...stages.uploading },
    { id: "extracting", ...stages.extracting },
    { id: "organizing", ...stages.organizing },
    { id: "analyzing", ...stages.analyzing },
    { id: "rating", ...stages.rating },
    { id: "recommending", ...stages.recommending },
    { id: "scoring", ...stages.scoring },
  ],
  resume_vs_jd: [
    { id: "uploading", ...stages.uploading },
    { id: "extracting", ...stages.extracting },
    { id: "comparing", ...stages.comparing },
  ],
};
