/**
 * Detects and validates links in untrusted text, such as an uploaded resume.
 * Every href the app builds from such text must come from this module.
 */

export interface TextSegment {
  text: string;
  /** Safe to use as an href. Null for plain text. */
  href: string | null;
  kind: "text" | "web" | "email";
}

const HAS_WEB_PROTOCOL = /^https?:\/\//i;
// "example.com", then nothing, a port, a path, a query or a fragment.
const BARE_HOST = /^(?:[a-z0-9-]+\.)+[a-z]{2,}(?::\d{1,5})?(?:[/?#]|$)/i;
// Rejects localhost and IP addresses, which no profile or project should use.
const PUBLIC_HOST = /\.(?:[a-z]{2,}|xn--[a-z0-9-]+)\.?$/i;
const EMAIL = /^[\w.+-]+@(?:[a-z0-9-]+\.)+[a-z]{2,}$/i;

/** Returns a safe http(s) URL, or null. Adds https:// if there is no protocol. */
export function toWebUrl(value: string): string | null {
  const text = value.trim();
  if (/[\s\\<>"\u0000-\u001f\u007f]/.test(text)) return null;
  const hasProtocol = HAS_WEB_PROTOCOL.test(text);
  if (!hasProtocol && !BARE_HOST.test(text)) return null;

  try {
    const url = new URL(hasProtocol ? text : `https://${text}`);
    const safe =
      (url.protocol === "https:" || url.protocol === "http:") &&
      PUBLIC_HOST.test(url.hostname) &&
      // "https://linkedin.com@evil.com" opens evil.com.
      !url.username &&
      !url.password;
    return safe ? url.href : null;
  } catch {
    return null;
  }
}

export function toMailto(value: string): string | null {
  const text = value.trim();
  return EMAIL.test(text) ? `mailto:${text}` : null;
}

export function toTel(value: string): string | null {
  const text = value.trim();
  if (!/^\+?[\d\s().-]+$/.test(text)) return null;
  const digits = text.replace(/\D/g, "");
  if (digits.length < 7 || digits.length > 15) return null;
  return `tel:${text.startsWith("+") ? "+" : ""}${digits}`;
}

const CONTACT_HREFS: Record<string, (value: string) => string | null> = {
  email: toMailto,
  phone: toTel,
  linkedin: toWebUrl,
  github: toWebUrl,
  portfolio: toWebUrl,
};

/** The href for a known contact field, or null if the value is not a link. */
export function contactHref(field: string, value: string): string | null {
  return CONTACT_HREFS[field]?.(value) ?? null;
}

/*
 * In running text, a name such as "Node.js" or "ASP.NET" looks like a domain.
 * So without a protocol or "www.", a link needs a common ending and a path, or
 * a host that only serves personal sites.
 */
const LINK_IN_TEXT = new RegExp(
  [
    String.raw`(?<![\w@./-])(?:https?:\/\/|www\.)[^\s<>"|•]+`,
    String.raw`(?<![\w@./-])(?:[a-z0-9-]+\.)+(?:com|org|edu|gov|dev|app|me|ca)\/[^\s<>"|•]+`,
    String.raw`(?<![\w@./-])[a-z0-9-]+\.(?:github\.io|gitlab\.io|vercel\.app|netlify\.app|pages\.dev)(?![\w-])(?:\/[^\s<>"|•]*)?`,
    String.raw`(?<![\w.+-])[\w.+-]+@(?:[a-z0-9-]+\.)+[a-z]{2,}`,
  ].join("|"),
  "gi"
);

const CLOSING_BRACKETS: Record<string, string> = { ")": "(", "]": "[", "}": "{" };

/** Removes sentence punctuation, but keeps a bracket opened inside the URL. */
function trimEnd(link: string): string {
  let end = link.length;
  while (end > 0) {
    const last = link[end - 1];
    const opening = CLOSING_BRACKETS[last];
    const kept = link.slice(0, end);
    const unbalanced =
      opening && kept.split(last).length > kept.split(opening).length;
    if (!unbalanced && !".,;:!?'*_’”".includes(last)) break;
    end -= 1;
  }
  return link.slice(0, end);
}

/** Splits text into plain and link segments. Joined, they equal the input. */
export function findLinks(text: string): TextSegment[] {
  const segments: TextSegment[] = [];
  let position = 0;
  const addText = (end: number) => {
    if (end > position) {
      const plain = text.slice(position, end);
      segments.push({ text: plain, href: null, kind: "text" });
    }
  };

  for (const match of text.matchAll(LINK_IN_TEXT)) {
    const link = trimEnd(match[0]);
    const email = toMailto(link);
    const href = email ?? toWebUrl(link);
    if (!href) continue;
    addText(match.index);
    segments.push({ text: link, href, kind: email ? "email" : "web" });
    position = match.index + link.length;
  }
  addText(text.length);
  return segments;
}
