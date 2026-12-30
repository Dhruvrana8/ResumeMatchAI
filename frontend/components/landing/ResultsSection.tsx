import type { ExtractedProfileResult, JobMatchResult } from "@/types/ats-score";
import type { ReportSource } from "@/types/report";
import { JobMatchResults } from "./JobMatchResults";
import { KeywordTags } from "./KeywordTags";
import { Panel } from "./Panel";
import { PersonalInformation } from "./PersonalInformation";
import { landingStrings } from "./strings";

const strings = landingStrings.profile;

interface ResultsSectionProps {
  results: JobMatchResult | ExtractedProfileResult | null;
  source: ReportSource;
}

export function ResultsSection({ results, source }: ResultsSectionProps) {
  if (!results) return null;

  if ("ats_score" in results) {
    return <JobMatchResults results={results} source={source} />;
  }

  if ("personal_information" in results) {
    const { personal_information, skills } = results;
    return (
      <div className="space-y-6 pb-10">
        <h2 className="type-section-title">{strings.heading}</h2>
        <Panel title={landingStrings.atsScore.personalInformation}>
          <PersonalInformation values={personal_information} />
        </Panel>
        <Panel title={landingStrings.atsScore.technicalSkills}>
          <KeywordTags
            items={skills.technical_skills ?? []}
            emptyText={strings.noTechnicalSkills}
          />
        </Panel>
        <Panel title={landingStrings.atsScore.softSkills}>
          <KeywordTags
            items={skills.soft_skills ?? []}
            emptyText={strings.noSoftSkills}
          />
        </Panel>
      </div>
    );
  }

  return (
    <p className="p-4 text-center text-muted-foreground">{strings.unknown}</p>
  );
}
