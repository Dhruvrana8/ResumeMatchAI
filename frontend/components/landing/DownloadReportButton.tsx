"use client";

import { useState } from "react";
import { Download, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { downloadReport } from "@/lib/report/download-report";
import type { AtsScoreResult, JobMatchResult } from "@/types/ats-score";
import type { ReportSource } from "@/types/report";
import { landingStrings } from "./strings";

const strings = landingStrings.report;

interface DownloadReportButtonProps {
  results: AtsScoreResult | JobMatchResult;
  source: ReportSource;
}

export function DownloadReportButton({
  results,
  source,
}: DownloadReportButtonProps) {
  const [status, setStatus] = useState<"idle" | "working" | "failed">("idle");
  const isWorking = status === "working";
  const Icon = isWorking ? LoaderCircle : Download;

  const handleDownload = async () => {
    setStatus("working");
    try {
      await downloadReport(results, source);
      setStatus("idle");
    } catch (error) {
      console.error("Report download failed:", error);
      setStatus("failed");
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      {status === "failed" && (
        <p role="alert" className="text-sm text-destructive">
          {strings.failed}
        </p>
      )}
      <Button variant="outline" onClick={handleDownload} disabled={isWorking}>
        <Icon
          className={isWorking ? "animate-spin" : undefined}
          aria-hidden="true"
        />
        {isWorking ? strings.preparing : strings.download}
      </Button>
    </div>
  );
}
