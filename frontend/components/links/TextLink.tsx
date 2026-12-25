import type { ReactNode } from "react";
import { ExternalLink } from "lucide-react";
import { cn } from "@/lib/utils";
import { linkStrings } from "./strings";

interface TextLinkProps {
  /** For untrusted input, use only an href from lib/links. */
  href: string;
  children: ReactNode;
  /** For a link that stands alone. Leave off inside sentences. */
  showIcon?: boolean;
  className?: string;
}

/**
 * A link out of the app: web links open in a new tab, while mailto: and tel:
 * open their own app. Use next/link for internal routes.
 */
export function TextLink({
  href,
  children,
  showIcon = false,
  className,
}: TextLinkProps) {
  const isWeb = /^https?:/i.test(href);
  return (
    <a
      href={href}
      {...(isWeb && { target: "_blank", rel: "noopener noreferrer" })}
      className={cn(
        "rounded-sm text-primary underline decoration-primary/40 underline-offset-4 transition-colors [overflow-wrap:anywhere] hover:text-primary-hover hover:decoration-current",
        className
      )}
    >
      {children}
      {isWeb && showIcon && (
        <ExternalLink
          aria-hidden
          className="ml-1 inline size-3.5 align-[-0.125em]"
        />
      )}
      {isWeb && <span className="sr-only"> {linkStrings.opensInNewTab}</span>}
    </a>
  );
}
