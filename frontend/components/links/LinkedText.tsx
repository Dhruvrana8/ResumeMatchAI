import { Fragment } from "react";
import { findLinks } from "@/lib/links";
import { TextLink } from "./TextLink";

/** Untrusted text with its web and email addresses made clickable. */
export function LinkedText({ text }: { text: string }) {
  return findLinks(text).map((segment, index) =>
    segment.href ? (
      <TextLink key={index} href={segment.href}>
        {segment.text}
      </TextLink>
    ) : (
      <Fragment key={index}>{segment.text}</Fragment>
    )
  );
}
