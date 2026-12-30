import { format } from "date-fns";
import type { Content, TDocumentDefinitions } from "pdfmake/interfaces";
import {
  ATS_THRESHOLDS,
  ATS_VERDICTS,
  getScoreTone,
  JOB_MATCH_THRESHOLDS,
  JOB_MATCH_VERDICTS,
} from "@/components/landing/score-tone";
import { landingStrings } from "@/components/landing/strings";
import type {
  AtsScoreResult,
  JobMatchResult,
  ScoreTone,
} from "@/types/ats-score";
import type { ReportSource } from "@/types/report";
import {
  bullets,
  contactDetails,
  entries,
  linked,
  section,
  tags,
} from "./pdf-blocks";
import { PDF_COLORS, PDF_STYLES, PDF_TONES } from "./report-styles";

const { atsScore, jobMatch, report, estimateNote } = landingStrings;

function scoreSummary(
  title: string,
  score: number,
  tone: ScoreTone,
  verdict: string
): Content[] {
  return [
    { text: title, bold: true, margin: [0, 18, 0, 0] },
    {
      text: [
        { text: String(score), style: "score", color: PDF_TONES[tone] },
        { text: ` ${atsScore.outOf}  `, color: PDF_COLORS.muted },
        { text: verdict, bold: true, color: PDF_TONES[tone] },
      ],
    },
    { text: estimateNote, style: "meta" },
  ];
}

function scoreTable(
  rows: { label: string; value: string; detail?: string }[]
): Content {
  return {
    layout: {
      hLineWidth: (line, node) =>
        line === 0 || line === node.table.body.length ? 0 : 0.5,
      vLineWidth: () => 0,
      hLineColor: () => PDF_COLORS.border,
      paddingLeft: () => 0,
      paddingRight: () => 0,
      paddingTop: () => 5,
      paddingBottom: () => 5,
    },
    table: {
      widths: ["*", "auto"],
      dontBreakRows: true,
      body: rows.map(({ label, value, detail }) => [
        {
          stack: [
            { text: label, bold: true },
            ...(detail
              ? [{ stack: [linked(detail)], color: PDF_COLORS.muted }]
              : []),
          ],
        },
        { text: value, bold: true, alignment: "right" },
      ]),
    },
  };
}

function atsContent(results: AtsScoreResult): Content[] {
  const tone = getScoreTone(results.ats_score, ATS_THRESHOLDS);
  return [
    ...scoreSummary(
      atsScore.title,
      results.ats_score,
      tone,
      ATS_VERDICTS[tone]
    ),
    ...section(atsScore.improvements, bullets(results.improvements)),
    ...section(
      atsScore.breakdown,
      scoreTable(
        results.breakdown.map((item) => ({
          label: item.label,
          value: `${item.score}/${item.max_score}`,
          detail: item.detail,
        }))
      )
    ),
    ...section(atsScore.strengths, bullets(results.strengths)),
    ...section(
      atsScore.personalInformation,
      contactDetails(results.personal_information)
    ),
    ...section(atsScore.keywords, tags(results.keywords)),
    ...section(atsScore.technicalSkills, tags(results.skills.technical_skills)),
    ...section(atsScore.softSkills, tags(results.skills.soft_skills)),
    ...section(
      atsScore.experience,
      entries(
        results.experience.map((entry) => ({
          ...entry,
          heading: [entry.title, entry.organisation],
        }))
      )
    ),
    ...section(
      atsScore.projects,
      entries(
        results.projects.map((entry) => ({ ...entry, heading: [entry.name] }))
      )
    ),
    ...section(
      atsScore.education,
      entries(
        results.education.map((entry) => ({
          ...entry,
          heading: [entry.qualification, entry.institution],
        }))
      )
    ),
    ...section(atsScore.certifications, bullets(results.certifications)),
  ];
}

function jobMatchContent(results: JobMatchResult): Content[] {
  const { ats_score, keyword_match: match, formatting_score } = results;
  const tone = getScoreTone(ats_score, JOB_MATCH_THRESHOLDS);
  return [
    ...scoreSummary(jobMatch.title, ats_score, tone, JOB_MATCH_VERDICTS[tone]),
    ...section(
      atsScore.breakdown,
      scoreTable([
        {
          label: jobMatch.matchedCount,
          value: `${match.matched_count}/${match.total_keywords}`,
        },
        {
          label: jobMatch.missingCount,
          value: `${match.missing_keywords.length}/${match.total_keywords}`,
        },
        { label: jobMatch.formatting, value: `${formatting_score}/100` },
      ])
    ),
    ...section(
      jobMatch.missing,
      ...(match.missing_keywords.length > 0
        ? [{ text: jobMatch.missingHint, style: "meta" }]
        : []),
      tags(match.missing_keywords, jobMatch.none)
    ),
    ...section(jobMatch.matched, tags(match.matched_keywords, jobMatch.none)),
  ];
}

/** Describes the PDF as plain data, so it can be tested without rendering. */
export function buildReport(
  results: AtsScoreResult | JobMatchResult,
  { resumeName, analyzedAt }: ReportSource
): TDocumentDefinitions {
  return {
    info: { title: `${report.title}: ${resumeName}` },
    pageSize: "LETTER",
    pageMargins: [48, 48, 48, 56],
    defaultStyle: { fontSize: 10, lineHeight: 1.25, color: PDF_COLORS.text },
    styles: PDF_STYLES,
    content: [
      { text: report.title, style: "title" },
      { text: report.resume(resumeName), style: "meta" },
      {
        text: report.analyzed(format(analyzedAt, "MMMM d, yyyy")),
        style: "meta",
      },
      ...("breakdown" in results
        ? atsContent(results)
        : jobMatchContent(results)),
    ],
    footer: (page, pageCount) => ({
      text: report.page(page, pageCount),
      style: "meta",
      alignment: "center",
      margin: [0, 20, 0, 0],
    }),
    // Keeps a section title off the bottom of a page.
    pageBreakBefore: (node, nodes) =>
      node.headlineLevel === 1 && nodes.getFollowingNodesOnPage().length === 0,
  };
}

/** Example: "Jane Doe CV - ATS report 2026-01-31.pdf". */
export function reportFileName({ resumeName, analyzedAt }: ReportSource) {
  const name = resumeName
    .replace(/\.pdf$/i, "")
    .replace(/[\\/:*?"<>|\u0000-\u001f]/g, "-")
    .trim();
  const date = format(analyzedAt, "yyyy-MM-dd");
  return `${name || report.defaultName} - ${report.fileLabel} ${date}.pdf`;
}
