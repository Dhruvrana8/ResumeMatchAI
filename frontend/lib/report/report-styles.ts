import type { StyleDictionary } from "pdfmake/interfaces";
import type { ScoreTone } from "@/types/ats-score";

/*
 * Fixed colours for paper. An exported file must look the same whichever theme
 * is active, so these do not follow the tokens in app/globals.css.
 */
export const PDF_COLORS = {
  text: "#0f172a",
  muted: "#475569",
  border: "#cbd5e1",
  link: "#4338ca",
};

export const PDF_TONES: Record<ScoreTone, string> = {
  success: "#047857",
  warning: "#b45309",
  error: "#b91c1c",
};

export const PDF_STYLES: StyleDictionary = {
  title: { fontSize: 20, bold: true },
  meta: { fontSize: 9, color: PDF_COLORS.muted },
  score: { fontSize: 36, bold: true },
  heading: { fontSize: 13, bold: true, margin: [0, 18, 0, 6] },
  link: { color: PDF_COLORS.link, decoration: "underline" },
};
