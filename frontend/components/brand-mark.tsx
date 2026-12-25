import { FileText } from "lucide-react";

export function BrandMark() {
  return (
    <span className="flex size-9 shrink-0 items-center justify-center rounded-md bg-primary text-primary-foreground">
      <FileText className="size-5" aria-hidden="true" />
    </span>
  );
}
