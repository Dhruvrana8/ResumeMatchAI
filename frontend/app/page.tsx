"use client";

import { useState } from "react";
import { Header } from "@/components/landing/Header";
import { ModeSelection } from "@/components/landing/ModeSelection";
import { UploadSection } from "@/components/landing/UploadSection";
import { ResultsSection } from "@/components/landing/ResultsSection";
import { Footer } from "@/components/landing/Footer";
import { AtsScoreResults } from "@/components/landing/AtsScoreResults";
import { landingStrings } from "@/components/landing/strings";
import { OperationProgress } from "@/components/progress/OperationProgress";
import { useResumeAnalysis } from "@/hooks/use-resume-analysis";
import type { ReportSource } from "@/types/report";

export default function Dashboard() {
  const [selectedMode, setSelectedMode] = useState<
    "score" | "compare" | "create-resume"
  >("score");
  const [showResults, setShowResults] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [analysisResults, setAnalysisResults] = useState<any>(null);
  const [reportSource, setReportSource] = useState<ReportSource | null>(null);
  const [error, setError] = useState<string | null>(null);
  const { progress, analyze, reset } = useResumeAnalysis();
  const isAnalyzing = progress.status === "running";

  const handleFileSelect = (selected: File | null) => {
    setError(null);
    reset();
    if (selected && !selected.name.toLowerCase().endsWith(".pdf")) {
      setError(landingStrings.upload.pdfOnly);
      return;
    }
    if (selected && selected.size > 5 * 1024 * 1024) {
      setError(landingStrings.upload.tooLarge);
      return;
    }
    setFile(selected);
  };

  const handleAnalyze = async () => {
    if (!file) {
      setError(landingStrings.upload.missingFile);
      return;
    }

    if (selectedMode === "compare" && !jobDescription) {
      setError(landingStrings.upload.missingJobDescription);
      return;
    }

    setError(null);
    setShowResults(false);

    const results = await analyze(
      file,
      selectedMode === "compare" ? jobDescription : null,
      selectedMode === "compare" ? "resume_vs_jd" : "resume_ats"
    );
    if (!results) return;

    setAnalysisResults(results);
    setReportSource({ resumeName: file.name, analyzedAt: new Date() });
    setShowResults(true);

    // Scroll to results
    setTimeout(() => {
      const reduceMotion = window.matchMedia(
        "(prefers-reduced-motion: reduce)"
      ).matches;
      document
        .getElementById("results-section")
        ?.scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
    }, 100);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <Header />

      <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 py-10 lg:px-8">
        <div className="text-center">
          <h1 className="type-page-title">{landingStrings.hero.title}</h1>
          <p className="mx-auto mt-3 max-w-2xl text-subtle-foreground">
            {landingStrings.hero.description}
          </p>
        </div>

        <ModeSelection
          selectedMode={selectedMode}
          onSelectMode={(mode) => {
            setSelectedMode(mode);
            reset();
          }}
        />

        <UploadSection
          onAnalyze={handleAnalyze}
          isAnalyzing={isAnalyzing}
          mode={selectedMode}
          file={file}
          error={error}
          jobDescription={jobDescription}
          onFileSelect={handleFileSelect}
          onJobDescriptionChange={setJobDescription}
        />

        <OperationProgress
          title={landingStrings.progress.title}
          successMessage={landingStrings.progress.ready}
          progress={progress}
          onRetry={handleAnalyze}
        />

        {showResults && analysisResults && reportSource && (
          <div id="results-section" className="scroll-mt-20">
            {"breakdown" in analysisResults ? (
              <AtsScoreResults
                results={analysisResults}
                source={reportSource}
              />
            ) : (
              <ResultsSection
                results={analysisResults}
                source={reportSource}
              />
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
