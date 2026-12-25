import type { AnalysisEvent } from "@/types/analysis";

/**
 * Reads newline-delimited JSON from a response that is still growing.
 * Call it with all the text so far. It returns only the new, complete events.
 */
export function createEventReader() {
  let position = 0;
  return (text: string): AnalysisEvent[] => {
    const end = text.lastIndexOf("\n") + 1;
    if (end <= position) return [];
    const lines = text.slice(position, end).split("\n");
    position = end;
    return lines.filter(Boolean).map((line) => JSON.parse(line));
  };
}

/** The same request can succeed later, unlike one with a bad file. */
export function isRetryable(status: number | undefined): boolean {
  return (
    status === undefined || status === 408 || status === 429 || status >= 500
  );
}
