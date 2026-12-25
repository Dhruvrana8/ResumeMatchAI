"use client";

import { useState } from "react";
import { Header } from "@/components/landing/Header";
import { ModeSelection } from "@/components/landing/ModeSelection";
import { UploadSection } from "@/components/landing/UploadSection";
import { ResultsSection } from "@/components/landing/ResultsSection";
import { Footer } from "@/components/landing/Footer";
import { AtsScoreResults } from "@/components/landing/AtsScoreResults";
import { landingStrings } from "@/components/landing/strings";
import { ApiClient } from "@/lib/api";

export default function Dashboard() {
  const [selectedMode, setSelectedMode] = useState<
    "score" | "compare" | "create-resume"
  >("score");
  const [showResults, setShowResults] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [jobDescription, setJobDescription] = useState("");
  const [analysisResults, setAnalysisResults] = useState<any>(null);
  const [error, setError] = useState<string | null>(null);

  const handleFileSelect = (selected: File | null) => {
    setError(null);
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
    setIsAnalyzing(true);
    setShowResults(false);

    try {
      const modeMap = {
        score: "resume_ats",
        compare: "resume_vs_jd",
        "create-resume": "resume_ats", // Fallback or handle appropriately
      };

      const results = await ApiClient.analyzeResume(
        file,
        selectedMode === "compare" ? jobDescription : null,
        modeMap[selectedMode] as "resume_ats" | "resume_vs_jd"
      );

      setAnalysisResults(results);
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
    } catch (err) {
      console.error("Analysis failed:", err);
      // fetch rejects with a TypeError when the backend cannot be reached.
      setError(
        err instanceof Error && !(err instanceof TypeError)
          ? err.message
          : landingStrings.upload.analysisFailed
      );
    } finally {
      setIsAnalyzing(false);
    }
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
          onSelectMode={setSelectedMode}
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

        {showResults && analysisResults && (
          <div id="results-section" className="scroll-mt-20">
            {"breakdown" in analysisResults ? (
              <AtsScoreResults results={analysisResults} />
            ) : (
              <ResultsSection results={analysisResults} />
            )}
          </div>
        )}
      </main>

      <Footer />
    </div>
  );
}
