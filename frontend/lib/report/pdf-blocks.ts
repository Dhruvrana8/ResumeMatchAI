import type { Content } from "pdfmake/interfaces";
import { landingStrings } from "@/components/landing/strings";
import { contactHref, findLinks } from "@/lib/links";
import { PDF_COLORS } from "./report-styles";

const { notFound } = landingStrings.atsScore;

interface Entry {
  heading: (string | null)[];
  dates?: string | null;
  highlights?: string[];
}

/** Untrusted text. Only addresses accepted by lib/links become clickable. */
export function linked(text: string): Content {
  return {
    text: findLinks(text).map((segment) =>
      segment.href
        ? { text: segment.text, link: segment.href, style: "link" }
        : segment.text
    ),
  };
}

export function section(title: string, ...body: Content[]): Content[] {
  return [{ text: title, style: "heading", headlineLevel: 1 }, ...body];
}

export function bullets(items: string[]): Content {
  if (items.length === 0) return { text: notFound, style: "meta" };
  return {
    ul: items.map((item) => ({
      stack: [linked(item)],
      margin: [0, 0, 0, 3],
    })),
  };
}

export function tags(items: string[], emptyText = notFound): Content {
  if (items.length === 0) return { text: emptyText, style: "meta" };
  return { text: items.join("  •  ") };
}

export function entries(items: Entry[]): Content {
  if (items.length === 0) return { text: notFound, style: "meta" };
  return {
    stack: items.map(({ heading, dates, highlights = [] }) => ({
      margin: [0, 0, 0, 8],
      stack: [
        {
          columns: [
            {
              width: "*",
              bold: true,
              stack: [linked(heading.filter(Boolean).join(", ") || notFound)],
            },
            { width: "auto", text: dates ?? "", style: "meta" },
          ],
          columnGap: 12,
          margin: [0, 0, 0, 3],
        },
        ...(highlights.length > 0 ? [bullets(highlights)] : []),
      ],
    })),
  };
}

export function contactDetails(values: Record<string, string | null>): Content {
  return {
    layout: "noBorders",
    table: {
      widths: [90, "*"],
      body: Object.entries(values).map(([field, value]) => {
        const label = field.replaceAll("_", " ");
        const href = value && contactHref(field, value);
        return [
          {
            text: label.charAt(0).toUpperCase() + label.slice(1),
            color: PDF_COLORS.muted,
          },
          href
            ? { text: value, link: href, style: "link" }
            : linked(value || notFound),
        ];
      }),
    },
  };
}
