import { contactHref } from "@/lib/links";
import { LinkedText } from "./LinkedText";
import { TextLink } from "./TextLink";

/**
 * One contact detail. The field says what the value is, so a bare domain is
 * enough here. A platform name with no URL stays plain text.
 */
export function ContactValue({
  field,
  value,
}: {
  field: string;
  value: string;
}) {
  const href = contactHref(field, value);
  return href ? (
    <TextLink href={href} showIcon>
      {value}
    </TextLink>
  ) : (
    <LinkedText text={value} />
  );
}
