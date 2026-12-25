import { TextLink } from "@/components/links/TextLink";
import { landingStrings } from "./strings";

const strings = landingStrings.footer;

const LINKS = [
  {
    label: strings.linkedin,
    href: "https://www.linkedin.com/in/dhruv-rana-bb94661b4/",
  },
  { label: strings.github, href: "https://github.com/Dhruvrana8" },
  { label: strings.email, href: "mailto:dhruvrana4@gmail.com" },
];

export function Footer() {
  return (
    <footer className="mt-auto border-t px-4 py-8 text-center text-sm text-muted-foreground">
      <p>{strings.copyright}</p>
      <div className="mt-2 flex flex-wrap items-center justify-center gap-x-3">
        <span>{strings.connect}</span>
        {LINKS.map(({ label, href }) => (
          <TextLink key={label} href={href} className="py-1">
            {label}
          </TextLink>
        ))}
      </div>
    </footer>
  );
}
