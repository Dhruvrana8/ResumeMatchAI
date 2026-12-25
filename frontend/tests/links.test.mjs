import assert from "node:assert/strict";
import { test } from "node:test";
import { findLinks, toMailto, toTel, toWebUrl } from "../lib/links.ts";

const links = (text) =>
  findLinks(text)
    .filter((segment) => segment.href)
    .map((segment) => [segment.text, segment.href]);

test("normalizes common URL formats", () => {
  for (const [input, expected] of [
    ["https://www.linkedin.com/in/jane", "https://www.linkedin.com/in/jane"],
    ["linkedin.com/in/jane", "https://linkedin.com/in/jane"],
    ["www.linkedin.com/in/jane", "https://www.linkedin.com/in/jane"],
    ["github.com/jane", "https://github.com/jane"],
    ["http://example.com", "http://example.com/"],
    [" www.example.com ", "https://www.example.com/"],
    ["janedoe.dev", "https://janedoe.dev/"],
    ["example.com:8443/x?y=1#z", "https://example.com:8443/x?y=1#z"],
  ]) {
    assert.equal(toWebUrl(input), expected, input);
  }
});

test("rejects unsafe and malformed URLs", () => {
  for (const input of [
    "javascript:alert(1)",
    "JaVaScRiPt:alert(1)//example.com",
    "java\nscript:alert(1)",
    "data:text/html,<script>alert(1)</script>",
    "vbscript:msgbox",
    "file:///etc/passwd",
    "ftp://example.com",
    "//evil.com",
    "/dashboard",
    "https://",
    "https://linkedin.com@evil.com/in/jane",
    "https://evil.com\\@linkedin.com",
    'https://example.com/"onclick="x',
    "http://localhost:8000",
    "http://127.0.0.1/",
    "http://2130706433/",
    "http://[::1]/",
    "LinkedIn",
    "jane@example.com",
    "",
  ]) {
    assert.equal(toWebUrl(input), null, input);
  }
});

test("finds links inside text and keeps the text unchanged", () => {
  const text =
    "See https://a.com/x, (www.b.org/y). GitHub:github.com/jane|linkedin.com/in/jane or jane@c.com.";
  assert.deepEqual(links(text), [
    ["https://a.com/x", "https://a.com/x"],
    ["www.b.org/y", "https://www.b.org/y"],
    ["github.com/jane", "https://github.com/jane"],
    ["linkedin.com/in/jane", "https://linkedin.com/in/jane"],
    ["jane@c.com", "mailto:jane@c.com"],
  ]);
  assert.equal(
    findLinks(text)
      .map((segment) => segment.text)
      .join(""),
    text
  );
  assert.deepEqual(links("https://en.wikipedia.org/wiki/A_(b)"), [
    ["https://en.wikipedia.org/wiki/A_(b)", "https://en.wikipedia.org/wiki/A_(b)"],
  ]);
  assert.deepEqual(links("jane.github.io"), [
    ["jane.github.io", "https://jane.github.io/"],
  ]);
});

test("does not link names that only look like domains", () => {
  for (const text of [
    "Node.js, ASP.NET, Socket.io and Next.js/React",
    "My LinkedIn and GitHub",
    "javascript:alert(1)",
    "Worked 2021.Then left. and/or 24/7",
    "https://linkedin.com@evil.com",
    "",
  ]) {
    assert.deepEqual(links(text), [], text);
  }
});

test("handles long hostile input quickly", () => {
  const start = performance.now();
  for (const part of ["a.", "a-", "www.", "a@", ")", "a.com/"]) {
    findLinks(part.repeat(10_000));
    findLinks(`https://a.com/${part.repeat(10_000)}`);
  }
  assert.ok(performance.now() - start < 5000);
});

test("builds email and phone links", () => {
  assert.equal(toMailto("jane+cv@example.com"), "mailto:jane+cv@example.com");
  assert.equal(toMailto("a@b.com?bcc=x@y.com"), null);
  assert.equal(toTel("+1 (613) 555-0199"), "tel:+16135550199");
  assert.equal(toTel("613.555.0199"), "tel:6135550199");
  assert.equal(toTel("2021"), null);
  assert.equal(toTel("call me"), null);
});
