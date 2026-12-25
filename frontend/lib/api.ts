import axios from "axios";
import { createEventReader, isRetryable } from "@/lib/analysis-stream";
import { apiStrings } from "@/lib/strings";
import type {
  AnalysisCallbacks,
  AnalysisEvent,
  AnalysisMode,
} from "@/types/analysis";

export const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";

/** The backend sends an event at least every 10 seconds. */
const SILENCE_LIMIT_MS = 45_000;

export class ApiError extends Error {
  readonly canRetry: boolean;

  constructor(message: string, status?: number) {
    super(message);
    this.name = "ApiError";
    this.canRetry = isRetryable(status);
  }
}

/** FastAPI sends a string for our errors, and a list for invalid fields. */
function errorDetail(body: unknown): string {
  try {
    const { detail } = JSON.parse(String(body));
    if (typeof detail === "string") return detail;
  } catch {
    // Not JSON, such as a proxy's error page.
  }
  return apiStrings.analysisFailed;
}

export class ApiClient {
  /** Rejects with an ApiError, or an axios cancel error if `signal` aborts. */
  static async analyzeResume(
    file: File,
    jobDescription: string | null,
    mode: AnalysisMode,
    { onUploadPercent, onStage, signal }: AnalysisCallbacks = {}
  ): Promise<any> {
    const formData = new FormData();
    formData.append("file", file);
    formData.append("mode", mode);

    if (jobDescription) {
      formData.append("job_description", jobDescription);
    }

    const readEvents = createEventReader();
    let outcome: AnalysisEvent | null = null;
    let connected = false;
    const handle = (text: string) => {
      for (const event of readEvents(text)) {
        connected = true;
        if (event.type === "stage") onStage?.(event.stage);
        else if (event.type !== "ping") outcome = event;
      }
    };

    const silence = new AbortController();
    let timer: ReturnType<typeof setTimeout>;
    const resetSilence = () => {
      clearTimeout(timer);
      timer = setTimeout(() => silence.abort(), SILENCE_LIMIT_MS);
    };
    const abort = () => silence.abort();
    signal?.addEventListener("abort", abort);
    resetSilence();

    try {
      const response = await axios.post<string>(
        "/ats_score/analyze/stream",
        formData,
        {
          baseURL: API_BASE_URL,
          // fetch cannot report upload progress.
          adapter: "xhr",
          responseType: "text",
          signal: silence.signal,
          onUploadProgress: ({ progress }) => {
            resetSilence();
            if (progress !== undefined) onUploadPercent?.(progress * 100);
          },
          onDownloadProgress: ({ event }) => {
            resetSilence();
            // An HTTP error has a plain JSON body, not events.
            if (event.target.status === 200) handle(event.target.responseText);
          },
        }
      );
      handle(response.data);
    } catch (error) {
      if (signal?.aborted) throw error;
      if (silence.signal.aborted) throw new ApiError(apiStrings.connectionLost);
      if (axios.isAxiosError(error)) {
        if (error.response) {
          throw new ApiError(
            errorDetail(error.response.data),
            error.response.status
          );
        }
        throw new ApiError(
          connected ? apiStrings.connectionLost : apiStrings.unreachable
        );
      }
      throw error;
    } finally {
      clearTimeout(timer!);
      signal?.removeEventListener("abort", abort);
    }

    return unwrap(outcome);
  }
}

function unwrap(outcome: AnalysisEvent | null) {
  if (outcome?.type === "result") return outcome.result;
  if (outcome?.type === "error") {
    throw new ApiError(outcome.detail, outcome.status);
  }
  throw new ApiError(apiStrings.connectionLost);
}
