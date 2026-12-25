import { toMailto, toTel, toWebUrl } from "@/lib/links";
import { LinkedText } from "./LinkedText";
import { TextLink } from "./TextLink";

const toHref: Record<string, (value: string) => string | null> = {
  email: toMailto,
  phone: toTel,
  linkedin: toWebUrl,
  github: toWebUrl,
  portfolio: toWebUrl,
};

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
  const href = toHref[field]?.(value);
  return href ? (
    <TextLink href={href} showIcon>
      {value}
    </TextLink>
  ) : (
    <LinkedText text={value} />
  );
}
