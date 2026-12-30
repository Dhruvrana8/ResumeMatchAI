import { LinkedText } from "@/components/links/LinkedText";
import { Progress } from "@/components/ui/progress";
import type { AtsScoreResult } from "@/types/ats-score";
import type { ReportSource } from "@/types/report";
import { KeywordTags } from "./KeywordTags";
import { Panel } from "./Panel";
import { PersonalInformation } from "./PersonalInformation";
import { ResultsHeading } from "./ResultsHeading";
import { ScoreCard } from "./ScoreCard";
import { ATS_THRESHOLDS, ATS_VERDICTS, getScoreTone } from "./score-tone";
import { landingStrings } from "./strings";

const strings = landingStrings.atsScore;

function NotFound() {
  return <p className="text-sm text-muted-foreground">{strings.notFound}</p>;
}

function Bullets({ items }: { items: string[] }) {
  if (items.length === 0) return <NotFound />;
  return (
    <ul className="type-body max-w-prose list-disc space-y-2 pl-5 marker:text-muted-foreground">
      {items.map((item, index) => (
        <li key={index}>
          <LinkedText text={item} />
        </li>
      ))}
    </ul>
  );
}

interface Entry {
  heading: (string | null)[];
  dates?: string | null;
  highlights?: string[];
}

function Entries({ items }: { items: Entry[] }) {
  if (items.length === 0) return <NotFound />;
  return (
    <ul className="space-y-5">
      {items.map(({ heading, dates, highlights = [] }, index) => (
        <li key={index} className="space-y-2">
          <div className="flex flex-wrap justify-between gap-x-4 text-sm">
            <span className="min-w-0 font-semibold text-foreground">
              <LinkedText
                text={heading.filter(Boolean).join(", ") || strings.notFound}
              />
            </span>
            {dates && <span className="text-muted-foreground">{dates}</span>}
          </div>
          {highlights.length > 0 && <Bullets items={highlights} />}
        </li>
      ))}
    </ul>
  );
}

interface AtsScoreResultsProps {
  results: AtsScoreResult;
  source: ReportSource;
}

export function AtsScoreResults({ results, source }: AtsScoreResultsProps) {
  const { ats_score, breakdown, personal_information, skills } = results;
  const tone = getScoreTone(ats_score, ATS_THRESHOLDS);

  return (
    <div className="space-y-6 pb-10">
      <ResultsHeading results={results} source={source} />
      <div className="grid gap-4 md:grid-cols-3">
        <ScoreCard
          title={strings.title}
          score={ats_score}
          tone={tone}
          verdict={ATS_VERDICTS[tone]}
        />

        <div className="md:col-span-2">
          <Panel title={strings.improvements}>
            <Bullets items={results.improvements} />
          </Panel>
        </div>
      </div>

      <Panel title={strings.breakdown}>
        <ul className="grid gap-x-8 gap-y-5 md:grid-cols-2">
          {breakdown.map((item) => (
            <li key={item.id} className="space-y-2">
              <div className="flex justify-between text-sm font-medium text-foreground">
                <span>{item.label}</span>
                <span className="tabular-nums">
                  {item.score}/{item.max_score}
                </span>
              </div>
              <Progress
                value={(item.score / item.max_score) * 100}
                aria-label={item.label}
              />
              <p className="text-sm text-muted-foreground">
                <LinkedText text={item.detail} />
              </p>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title={strings.strengths}>
        <Bullets items={results.strengths} />
      </Panel>

      <Panel title={strings.personalInformation}>
        <PersonalInformation values={personal_information} />
      </Panel>

      <Panel title={strings.keywords}>
        <KeywordTags items={results.keywords} />
      </Panel>
      <Panel title={strings.technicalSkills}>
        <KeywordTags items={skills.technical_skills} />
      </Panel>
      <Panel title={strings.softSkills}>
        <KeywordTags items={skills.soft_skills} />
      </Panel>

      <Panel title={strings.experience}>
        <Entries
          items={results.experience.map((entry) => ({
            ...entry,
            heading: [entry.title, entry.organisation],
          }))}
        />
      </Panel>
      <Panel title={strings.projects}>
        <Entries
          items={results.projects.map((entry) => ({
            ...entry,
            heading: [entry.name],
          }))}
        />
      </Panel>
      <Panel title={strings.education}>
        <Entries
          items={results.education.map((entry) => ({
            ...entry,
            heading: [entry.qualification, entry.institution],
          }))}
        />
      </Panel>
      <Panel title={strings.certifications}>
        <Bullets items={results.certifications} />
      </Panel>
    </div>
  );
}
