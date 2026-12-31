import { describe, expect, it } from "vitest";
import { canonicalUrl, robotsDirective } from "./seo";

describe("SEO defaults", () => {
  it("does not expose a canonical URL before a site domain is configured", () => {
    expect(canonicalUrl("/contact", undefined)).toBeUndefined();
  });

  it("builds a canonical URL from the configured site domain", () => {
    expect(canonicalUrl("/contact", new URL("https://client.example"))).toBe(
      "https://client.example/contact",
    );
  });

  it("keeps placeholder content out of search results", () => {
    expect(robotsDirective(false, undefined)).toBe("noindex, nofollow");
    expect(robotsDirective(false, new URL("https://client.example"))).toBe(
      "noindex, nofollow",
    );
    expect(robotsDirective(true, undefined)).toBe("noindex, nofollow");
  });

  it("allows indexing only after publication is explicit and a domain exists", () => {
    expect(robotsDirective(true, new URL("https://client.example"))).toBe(
      "index, follow",
    );
  });
});
