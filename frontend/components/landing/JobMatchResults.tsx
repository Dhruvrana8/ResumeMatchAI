import { ChevronDown } from "lucide-react";
import { Progress } from "@/components/ui/progress";
import type { JobMatchResult } from "@/types/ats-score";
import type { ReportSource } from "@/types/report";
import { KeywordTags } from "./KeywordTags";
import { ResultsHeading } from "./ResultsHeading";
import { ScoreCard } from "./ScoreCard";
import {
  getScoreTone,
  JOB_MATCH_THRESHOLDS,
  JOB_MATCH_VERDICTS,
} from "./score-tone";
import { landingStrings } from "./strings";

const strings = landingStrings.jobMatch;

interface MetricProps {
  label: string;
  value: number;
  total: number;
  tone: "primary" | "success" | "error";
}

function Metric({ label, value, total, tone }: MetricProps) {
  return (
    <div className="flex flex-col justify-between gap-4 rounded-xl border bg-card p-5 shadow-xs">
      <p className="flex flex-wrap items-baseline justify-between gap-2">
        <span className="text-sm text-subtle-foreground">{label}</span>
        <span className="text-2xl font-semibold tabular-nums">
          {value}
          <span className="text-base font-medium text-muted-foreground">
            /{total}
          </span>
        </span>
      </p>
      <Progress
        value={Math.min((value / (total || 1)) * 100, 100)}
        tone={tone}
        aria-label={label}
      />
    </div>
  );
}

interface KeywordGroupProps {
  title: string;
  items: string[];
  status: "matched" | "missing";
  hint?: string;
}

function KeywordGroup({ title, items, status, hint }: KeywordGroupProps) {
  return (
    <details
      className="group overflow-hidden rounded-xl border bg-card shadow-xs"
      open={items.length > 0}
    >
      <summary className="flex cursor-pointer list-none items-center gap-3 p-4 transition-colors hover:bg-accent focus-visible:-outline-offset-2">
        <h3 className="type-card-title">{title}</h3>
        <span className="type-caption rounded-full bg-muted px-2 py-0.5 font-medium text-muted-foreground tabular-nums">
          {items.length}
        </span>
        <ChevronDown
          className="ml-auto size-5 text-muted-foreground transition-transform group-open:rotate-180"
          aria-hidden="true"
        />
      </summary>
      <div className="space-y-3 border-t p-4">
        {hint && items.length > 0 && (
          <p className="text-sm text-muted-foreground">{hint}</p>
        )}
        <KeywordTags items={items} status={status} emptyText={strings.none} />
      </div>
    </details>
  );
}

interface JobMatchResultsProps {
  results: JobMatchResult;
  source: ReportSource;
}

export function JobMatchResults({ results, source }: JobMatchResultsProps) {
  const { ats_score, keyword_match, formatting_score } = results;
  const { matched_count, total_keywords, matched_keywords, missing_keywords } =
    keyword_match;
  const tone = getScoreTone(ats_score, JOB_MATCH_THRESHOLDS);

  return (
    <div className="space-y-6 pb-10">
      <ResultsHeading results={results} source={source} />

      <div className="grid gap-4 md:grid-cols-3">
        <ScoreCard
          title={strings.title}
          score={ats_score}
          tone={tone}
          verdict={JOB_MATCH_VERDICTS[tone]}
        />
        <div className="grid gap-4 md:col-span-2">
          <Metric
            label={strings.matchedCount}
            value={matched_count}
            total={total_keywords}
            tone="success"
          />
          <Metric
            label={strings.missingCount}
            value={missing_keywords.length}
            total={total_keywords}
            tone="error"
          />
          <Metric
            label={strings.formatting}
            value={formatting_score}
            total={100}
            tone="primary"
          />
        </div>
      </div>

      <KeywordGroup
        title={strings.missing}
        items={missing_keywords}
        status="missing"
        hint={strings.missingHint}
      />
      <KeywordGroup
        title={strings.matched}
        items={matched_keywords}
        status="matched"
      />
    </div>
  );
}
