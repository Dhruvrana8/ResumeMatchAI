import assert from "node:assert/strict";
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { test } from "node:test";

// Resolve the "@/" alias and extensionless imports as Next.js does.
registerHooks({
  resolve(specifier, context, next) {
    if (/^(@\/|\.)/.test(specifier) && !context.parentURL.includes("node_modules")) {
      const url = specifier.startsWith("@/")
        ? new URL(`../${specifier.slice(2)}.ts`, import.meta.url)
        : new URL(`${specifier}.ts`, context.parentURL);
      if (existsSync(url)) return next(url.href, context);
    }
    return next(specifier, context);
  },
});

const { buildReport, reportFileName } = await import(
  "../lib/report/report-document.ts"
);

const source = {
  resumeName: "Jane Doe.pdf",
  analyzedAt: new Date(2026, 0, 31, 23, 30),
};

const ats = {
  ats_score: 78,
  breakdown: [
    { id: "a", label: "Contact", score: 8, max_score: 10, detail: "No phone." },
  ],
  personal_information: {
    full_name: "Jane Doe",
    email: "jane@example.com",
    portfolio: "javascript:alert(1)",
    phone: null,
  },
  skills: { technical_skills: ["Node.js"], soft_skills: [] },
  keywords: ["FastAPI"],
  experience: [
    { title: "Dev", organisation: null, dates: "2024", highlights: ["Built X"] },
  ],
  education: [{ qualification: "BSc", institution: "Carleton", dates: null }],
  projects: [{ name: "Site", highlights: ["See https://a.com/x."] }],
  certifications: ["AWS SAA"],
  strengths: ["Clear"],
  improvements: ["Add numbers"],
};

const jobMatch = {
  ats_score: 35,
  keyword_match: {
    matched_count: 1,
    total_keywords: 3,
    matched_keywords: ["Python"],
    missing_keywords: ["Go", "Rust"],
  },
  formatting_score: 90,
};

/** Every string and link in the document, in reading order. */
function read(node, found = { text: "", links: [] }) {
  if (typeof node === "string") found.text += `${node}\n`;
  else if (Array.isArray(node)) node.forEach((item) => read(item, found));
  else if (node && typeof node === "object") {
    if (node.link) found.links.push(node.link);
    for (const key of ["text", "stack", "ul", "columns", "table", "body"]) {
      read(node[key], found);
    }
  }
  return found;
}

test("resume report contains every part of the result", () => {
  const { text } = read(buildReport(ats, source).content);
  for (const part of [
    "Resume: Jane Doe.pdf", "Analyzed: January 31, 2026", "78", "Strong",
    "Contact", "8/10", "No phone.", "Jane Doe", "Node.js", "FastAPI", "Dev",
    "2024", "Built X", "BSc, Carleton", "Site", "AWS SAA", "Clear",
    "Add numbers", "Not found",
  ]) {
    assert.ok(text.includes(part), part);
  }
});

test("only safe addresses become links", () => {
  const { links } = read(buildReport(ats, source).content);
  assert.deepEqual(links, ["mailto:jane@example.com", "https://a.com/x"]);
});

test("job match report contains the scores and keywords", () => {
  const { text } = read(buildReport(jobMatch, source).content);
  for (const part of ["35", "Poor Match", "1/3", "2/3", "90/100", "Python", "Go"]) {
    assert.ok(text.includes(part), part);
  }
});

test("file name is dated and safe", () => {
  assert.equal(
    reportFileName(source),
    "Jane Doe - ATS report 2026-01-31.pdf"
  );
  assert.equal(
    reportFileName({ ...source, resumeName: 'a/b:"c".PDF' }),
    "a-b--c- - ATS report 2026-01-31.pdf"
  );
  assert.equal(
    reportFileName({ ...source, resumeName: ".pdf" }),
    "Resume - ATS report 2026-01-31.pdf"
  );
});
