import { ContactValue } from "@/components/links/ContactValue";
import { landingStrings } from "./strings";

export function PersonalInformation({
  values,
}: {
  values: Record<string, string | null>;
}) {
  return (
    <dl className="grid gap-4 text-sm sm:grid-cols-2">
      {Object.entries(values).map(([key, value]) => (
        <div key={key} className="min-w-0">
          <dt className="text-muted-foreground capitalize">
            {key.replaceAll("_", " ")}
          </dt>
          <dd className="font-medium break-words">
            {value ? (
              <ContactValue field={key} value={value} />
            ) : (
              landingStrings.atsScore.notFound
            )}
          </dd>
        </div>
      ))}
    </dl>
  );
}
