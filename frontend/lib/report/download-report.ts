import type { AtsScoreResult, JobMatchResult } from "@/types/ats-score";
import type { ReportSource } from "@/types/report";
import { buildReport, reportFileName } from "./report-document";

/** Builds the PDF in the browser, so the report is never sent anywhere. */
export async function downloadReport(
  results: AtsScoreResult | JobMatchResult,
  source: ReportSource
): Promise<void> {
  // The library and its fonts are large. Load them only when they are needed.
  const [{ default: pdfMake }, { default: fonts }] = await Promise.all([
    import("pdfmake/build/pdfmake"),
    import("pdfmake/build/vfs_fonts"),
  ]);
  pdfMake.addVirtualFileSystem(fonts);
  await pdfMake
    .createPdf(buildReport(results, source))
    .download(reportFileName(source));
}
