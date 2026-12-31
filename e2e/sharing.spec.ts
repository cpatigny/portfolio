import { expect, test } from "@playwright/test";
import { studyPaths } from "./study-paths";

test.use({ javaScriptEnabled: false });

test("publishes distinct share cards in the initial HTML of every public page", async ({
  page,
  request,
}) => {
  const images = new Set<string>();
  const paths = ["/", ...studyPaths];
  for (const path of paths) {
    await page.goto(path);
    const canonical = new URL(path, "https://clementpatigny.com").href;
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      "index, follow",
    );
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      "href",
      canonical,
    );
    await expect(page.locator('meta[property="og:url"]')).toHaveAttribute(
      "content",
      canonical,
    );
    await expect(page.locator('meta[property="og:title"]')).toHaveAttribute(
      "content",
      await page.title(),
    );
    await expect(
      page.locator('meta[property="og:description"]'),
    ).toHaveAttribute("content", /\S/);
    await expect(page.locator('meta[name="twitter:card"]')).toHaveAttribute(
      "content",
      "summary_large_image",
    );
    const imageURL = new URL(
      (await page
        .locator('meta[property="og:image"]')
        .getAttribute("content")) ?? "",
    );
    await expect(page.locator('meta[name="twitter:image"]')).toHaveAttribute(
      "content",
      imageURL.href,
    );
    expect(imageURL.origin).toBe(new URL(canonical).origin);
    const response = await request.get(imageURL.pathname);
    await expect(response).toBeOK();
    expect(response.headers()["content-type"]).toContain("image/jpeg");
    images.add(imageURL.href);
  }
  expect(images.size).toBe(paths.length);
});
