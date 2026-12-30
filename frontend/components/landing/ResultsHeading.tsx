import type { AtsScoreResult, JobMatchResult } from "@/types/ats-score";
import type { ReportSource } from "@/types/report";
import { DownloadReportButton } from "./DownloadReportButton";
import { landingStrings } from "./strings";

interface ResultsHeadingProps {
  results: AtsScoreResult | JobMatchResult;
  source: ReportSource;
}

export function ResultsHeading({ results, source }: ResultsHeadingProps) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <h2 className="type-section-title">{landingStrings.jobMatch.heading}</h2>
      <DownloadReportButton results={results} source={source} />
    </div>
  );
}
