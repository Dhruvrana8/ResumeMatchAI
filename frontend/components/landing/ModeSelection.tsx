"use client";

import { Gauge, GitCompareArrows, Lock } from "lucide-react";
import { cn } from "@/lib/utils";
import { landingStrings } from "./strings";

const strings = landingStrings.modes;

type Mode = "score" | "compare" | "create-resume";

interface ModeSelectionProps {
  selectedMode: Mode;
  onSelectMode: (mode: Mode) => void;
}

const MODES = [
  { mode: "score", label: strings.score, Icon: Gauge, disabled: false },
  {
    mode: "compare",
    label: strings.compare,
    Icon: GitCompareArrows,
    disabled: false,
  },
  {
    mode: "create-resume",
    label: strings.createResume,
    Icon: Lock,
    disabled: true,
  },
] as const;

export function ModeSelection({
  selectedMode,
  onSelectMode,
}: ModeSelectionProps) {
  return (
    <div
      role="group"
      aria-label={strings.groupLabel}
      className="mx-auto flex w-full flex-col gap-1 rounded-lg border bg-muted p-1 sm:w-fit sm:flex-row"
    >
      {MODES.map(({ mode, label, Icon, disabled }) => {
        const isSelected = mode === selectedMode;
        return (
          <button
            key={mode}
            type="button"
            disabled={disabled}
            aria-pressed={isSelected}
            onClick={() => onSelectMode(mode)}
            className={cn(
              "flex min-h-10 items-center justify-center gap-2 rounded-md border border-transparent px-4 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-60",
              isSelected
                ? "border-border bg-card text-primary shadow-xs"
                : "text-muted-foreground enabled:hover:text-foreground"
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
