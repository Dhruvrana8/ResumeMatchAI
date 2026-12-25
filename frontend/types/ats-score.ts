export interface ScoreItem {
  id: string;
  label: string;
  score: number;
  max_score: number;
  detail: string;
}

export interface AtsScoreResult {
  ats_score: number;
  breakdown: ScoreItem[];
  personal_information: Record<string, string | null>;
  skills: { technical_skills: string[]; soft_skills: string[] };
  keywords: string[];
  experience: {
    title: string | null;
    organisation: string | null;
    dates: string | null;
    highlights: string[];
  }[];
  education: {
    qualification: string | null;
    institution: string | null;
    dates: string | null;
  }[];
  projects: { name: string | null; highlights: string[] }[];
  certifications: string[];
  strengths: string[];
  improvements: string[];
}

export interface JobMatchResult {
  ats_score: number;
  keyword_match: {
    matched_count: number;
    total_keywords: number;
    matched_keywords: string[];
    missing_keywords: string[];
  };
  formatting_score: number;
}

export type ExtractedProfileResult = Pick<
  AtsScoreResult,
  "personal_information" | "skills"
>;

export type ScoreTone = "success" | "warning" | "error";

/** Lowest score for each band; anything under `average` is the lowest band. */
export interface ScoreThresholds {
  good: number;
  average: number;
}
