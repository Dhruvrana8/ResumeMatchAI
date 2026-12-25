"use client";

import { Check, Circle, Loader2, X } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";
import type { ProgressState } from "@/types/progress";
import { progressStrings as strings } from "./strings";

type StageStatus = "completed" | "inProgress" | "failed" | "pending";

const stageIcons = {
  completed: <Check className="size-4 text-success" />,
  inProgress: <Loader2 className="size-4 animate-spin text-primary" />,
  failed: <X className="size-4 text-destructive" />,
  pending: <Circle className="size-4 text-muted-foreground" />,
};

function stageStatus(index: number, progress: ProgressState): StageStatus {
  if (index < progress.current) return "completed";
  if (index > progress.current) return "pending";
  return progress.status === "error" ? "failed" : "inProgress";
}

interface OperationProgressProps {
  title: string;
  successMessage: string;
  progress: ProgressState;
  onRetry?: () => void;
}

/**
 * Progress of any multi-stage operation. Keep it mounted while idle, because
 * screen readers only announce changes to a live region they already know.
 */
export function OperationProgress({
  title,
  successMessage,
  progress,
  onRetry,
}: OperationProgressProps) {
  const { status, stages, current, percent, error, canRetry } = progress;
  const running = status === "running";
  const message = running
    ? stages[current]?.message
    : status === "success"
      ? successMessage
      : null;

  return (
    <>
      <p role="status" className="sr-only">
        {message}
      </p>
      {status !== "idle" && (
        <section
          aria-label={title}
          aria-busy={running}
          className="rounded-xl border bg-card p-6 shadow-sm"
        >
          {status === "error" ? (
            <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
              <Alert variant="destructive" className="block flex-1 py-2">
                {error}
              </Alert>
              {canRetry && onRetry && (
                <Button onClick={onRetry}>{strings.retry}</Button>
              )}
            </div>
          ) : (
            <>
              <div className="flex items-start justify-between gap-4 text-sm">
                {/* The live region above already reads this out. */}
                <p aria-hidden="true" className="font-medium">
                  {message}
                </p>
                {running && (
                  <p className="shrink-0 text-muted-foreground tabular-nums">
                    {percent === null
                      ? strings.step(current + 1, stages.length)
                      : strings.percent(percent)}
                  </p>
                )}
              </div>
              <Progress
                className="mt-4"
                value={running ? percent : 100}
                tone={running ? "primary" : "success"}
                aria-label={title}
              />
            </>
          )}

          <ol className="mt-5 grid gap-x-6 gap-y-3 text-sm sm:grid-cols-2 lg:grid-cols-3">
            {stages.map((stage, index) => {
              const state = stageStatus(index, progress);
              return (
                <li
                  key={stage.id}
                  aria-current={state === "inProgress" ? "step" : undefined}
                  className={cn(
                    "flex items-center gap-2 transition-colors",
                    state === "pending"
                      ? "text-muted-foreground"
                      : "text-foreground"
                  )}
                >
                  <span aria-hidden="true" className="shrink-0">
                    {stageIcons[state]}
                  </span>
                  {stage.label}
                  <span className="sr-only">({strings[state]})</span>
                </li>
              );
            })}
          </ol>
        </section>
      )}
    </>
  );
}
