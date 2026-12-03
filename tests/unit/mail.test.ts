import { describe, expect, it } from "vitest";
import { escapeHtml } from "@/lib/mail";

describe("escapeHtml", () => {
  it("neutrališe HTML iz korisničkog imena", () => {
    expect(escapeHtml(`<a href="x">Ana</a> & 'co'`)).toBe("&lt;a href=&quot;x&quot;&gt;Ana&lt;/a&gt; &amp; &#39;co&#39;");
  });
});
