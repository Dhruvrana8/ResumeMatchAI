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
