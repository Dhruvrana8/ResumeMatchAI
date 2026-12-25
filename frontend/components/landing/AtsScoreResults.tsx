import type { ReactNode } from "react";
import { Progress } from "@/components/ui/progress";
import type { AtsScoreResult } from "@/types/ats-score";
import { landingStrings } from "./strings";

const strings = landingStrings.atsScore;

function Panel({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="glass-panel rounded-2xl p-6">
      <h4 className="text-lg font-semibold mb-4 text-primary">{title}</h4>
      {children}
    </section>
  );
}

function NotFound() {
  return <p className="text-sm text-muted-foreground">{strings.notFound}</p>;
}

function Tags({ items }: { items: string[] }) {
  if (items.length === 0) return <NotFound />;
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item, index) => (
        <li
          key={index}
          className="px-3 py-1 rounded-md text-sm font-medium bg-primary/10 text-foreground border border-primary/20"
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

function Bullets({ items }: { items: string[] }) {
  if (items.length === 0) return <NotFound />;
  return (
    <ul className="list-disc pl-5 space-y-2 text-sm text-foreground">
      {items.map((item, index) => (
        <li key={index}>{item}</li>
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
            <span className="font-semibold text-foreground">
              {heading.filter(Boolean).join(", ") || strings.notFound}
            </span>
            {dates && <span className="text-muted-foreground">{dates}</span>}
          </div>
          {highlights.length > 0 && <Bullets items={highlights} />}
        </li>
      ))}
    </ul>
  );
}

function verdict(score: number) {
  if (score >= 75) return strings.good;
  return score >= 50 ? strings.average : strings.poor;
}

export function AtsScoreResults({ results }: { results: AtsScoreResult }) {
  const { ats_score, breakdown, personal_information, skills } = results;

  return (
    <div className="space-y-6 pb-10">
      <div className="grid gap-6 md:grid-cols-3">
        <section className="glass-panel rounded-2xl p-6 flex flex-col items-center justify-center text-center">
          <h3 className="text-sm font-medium text-muted-foreground">
            {strings.title}
          </h3>
          <p className="text-7xl font-black text-foreground my-2">{ats_score}</p>
          <p className="text-sm text-muted-foreground">{strings.outOf}</p>
          <p className="mt-3 font-semibold text-primary">{verdict(ats_score)}</p>
        </section>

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
                <span>
                  {item.score}/{item.max_score}
                </span>
              </div>
              <Progress
                value={(item.score / item.max_score) * 100}
                aria-label={item.label}
              />
              <p className="text-sm text-muted-foreground">{item.detail}</p>
            </li>
          ))}
        </ul>
      </Panel>

      <Panel title={strings.strengths}>
        <Bullets items={results.strengths} />
      </Panel>

      <Panel title={strings.personalInformation}>
        <dl className="grid gap-4 text-sm sm:grid-cols-2">
          {Object.entries(personal_information).map(([key, value]) => (
            <div key={key} className="min-w-0">
              <dt className="text-muted-foreground capitalize">
                {key.replaceAll("_", " ")}
              </dt>
              <dd className="font-medium text-foreground break-words">
                {value || strings.notFound}
              </dd>
            </div>
          ))}
        </dl>
      </Panel>

      <Panel title={strings.keywords}>
        <Tags items={results.keywords} />
      </Panel>
      <Panel title={strings.technicalSkills}>
        <Tags items={skills.technical_skills} />
      </Panel>
      <Panel title={strings.softSkills}>
        <Tags items={skills.soft_skills} />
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
