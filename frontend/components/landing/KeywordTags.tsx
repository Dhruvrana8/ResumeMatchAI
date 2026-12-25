import { Check, CircleDashed, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { landingStrings } from "./strings";

const STATUS = {
  matched: { variant: "success", Icon: Check },
  partial: { variant: "warning", Icon: CircleDashed },
  missing: { variant: "error", Icon: Plus },
  neutral: { variant: "secondary", Icon: null },
} as const;

interface KeywordTagsProps {
  items: string[];
  status?: keyof typeof STATUS;
  emptyText?: string;
}

export function KeywordTags({
  items,
  status = "neutral",
  emptyText = landingStrings.atsScore.notFound,
}: KeywordTagsProps) {
  if (items.length === 0) {
    return <p className="text-sm text-muted-foreground">{emptyText}</p>;
  }

  const { variant, Icon } = STATUS[status];
  return (
    <ul className="flex flex-wrap gap-2">
      {items.map((item, index) => (
        <li key={index} className="max-w-full">
          <Badge
            variant={variant}
            className="max-w-full px-2.5 py-1 text-sm break-words whitespace-normal"
          >
            {Icon && <Icon aria-hidden="true" />}
            {item}
          </Badge>
        </li>
      ))}
    </ul>
  );
}
