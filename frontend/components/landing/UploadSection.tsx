"use client";

import { useState } from "react";
import { FileCheck, Loader2, Upload } from "lucide-react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { cn } from "@/lib/utils";
import { landingStrings } from "./strings";

const strings = landingStrings.upload;

interface UploadSectionProps {
  onAnalyze: () => void;
  isAnalyzing: boolean;
  mode: "score" | "compare" | "create-resume";
  file: File | null;
  error: string | null;
  jobDescription: string;
  onFileSelect: (file: File | null) => void;
  onJobDescriptionChange: (text: string) => void;
}

export function UploadSection({
  onAnalyze,
  isAnalyzing,
  mode,
  file,
  error,
  jobDescription,
  onFileSelect,
  onJobDescriptionChange,
}: UploadSectionProps) {
  const [isDragging, setIsDragging] = useState(false);
  const isCompareMode = mode === "compare";
  const DropIcon = file ? FileCheck : Upload;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      onFileSelect(e.target.files[0]);
    }
    // Lets the same file be chosen again after a rejection.
    e.target.value = "";
  };

  return (
    <section className="overflow-hidden rounded-xl border bg-card shadow-sm">
      <h2 className="type-card-title border-b px-6 py-4">{strings.title}</h2>

      <div
        className={cn(
          "grid gap-6 p-6",
          isCompareMode ? "md:grid-cols-2" : "mx-auto max-w-2xl"
        )}
      >
        <div className="flex flex-col gap-3">
          <Label htmlFor="resume-file">{strings.resumeLabel}</Label>
          {/* The transparent input covers the area, so it takes clicks and drops. */}
          <div
            onDragOver={() => setIsDragging(true)}
            onDragLeave={() => setIsDragging(false)}
            onDrop={() => setIsDragging(false)}
            className={cn(
              "relative flex h-64 w-full flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-input bg-background px-4 text-center transition-colors hover:border-primary hover:bg-primary-subtle has-focus-visible:border-primary has-focus-visible:ring-2 has-focus-visible:ring-ring has-focus-visible:ring-offset-2 has-focus-visible:ring-offset-card",
              file && "border-solid border-success",
              error && !file && "border-destructive",
              isDragging && "border-solid border-primary bg-primary-subtle"
            )}
          >
            <input
              id="resume-file"
              type="file"
              accept=".pdf"
              aria-describedby="resume-file-hint"
              disabled={isAnalyzing}
              onChange={handleFileChange}
              className="absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0 disabled:cursor-not-allowed"
            />
            <DropIcon
              className={cn(
                "mb-3 size-8",
                file && !isDragging ? "text-success" : "text-primary"
              )}
              aria-hidden="true"
            />
            <p className="max-w-full text-sm font-medium break-words">
              {isDragging ? strings.dropNow : file ? file.name : strings.prompt}
            </p>
            <p
              id="resume-file-hint"
              className="type-caption text-subtle-foreground"
            >
              {file ? strings.replaceHint : strings.requirements}
            </p>
          </div>
        </div>

        {isCompareMode && (
          <div className="flex flex-col gap-3">
            <Label htmlFor="job-description">
              {strings.jobDescriptionLabel}
            </Label>
            <div>
              <Textarea
                id="job-description"
                value={jobDescription}
                onChange={(e) => onJobDescriptionChange(e.target.value)}
                className="field-sizing-fixed h-64 resize-none p-4 leading-relaxed"
                placeholder={strings.jobDescriptionPlaceholder}
              />
              <p className="type-caption mt-2 text-right text-muted-foreground tabular-nums">
                {strings.characters(jobDescription.length)}
              </p>
            </div>
          </div>
        )}
      </div>

      <div className="flex flex-col gap-4 border-t px-6 py-4 sm:flex-row sm:items-center sm:justify-end">
        {error && (
          <Alert variant="destructive" className="block flex-1 py-2">
            {error}
          </Alert>
        )}
        <Button
          size="lg"
          onClick={onAnalyze}
          disabled={isAnalyzing}
          aria-busy={isAnalyzing}
          className="w-full sm:w-auto"
        >
          {isAnalyzing && (
            <Loader2 className="animate-spin" aria-hidden="true" />
          )}
          {isAnalyzing
            ? strings.analyzing
            : isCompareMode
            ? strings.analyzeCompare
            : strings.analyzeScore}
        </Button>
        <span role="status" className="sr-only">
          {isAnalyzing ? strings.analyzing : ""}
        </span>
      </div>
    </section>
  );
}
