import { expect, test } from "@playwright/test";
import { siteConfig } from "../src/config/site";

test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 720 } });

test("legal information is reachable from the footer without scripts", async ({
  page,
  request,
}) => {
  const sitemap = await (await request.get("/sitemap-0.xml")).text();
  await page.goto("/");
  for (const [label, path] of [
    ["Mentions légales", siteConfig.legal],
    ["Confidentialité", siteConfig.privacy],
  ]) {
    await page
      .getByRole("contentinfo")
      .getByRole("link", { name: label })
      .click();
    await expect(page).toHaveURL(path);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
    expect(sitemap).not.toContain(path);
    if (path === siteConfig.legal) {
      await expect(
        page.getByRole("link", { name: /Déclarer un litige/ }),
      ).toHaveAttribute("href", "https://www.cm2c.net/declarer-un-litige.php");
    }
    await expect(
      page.locator(`main a[href="mailto:${siteConfig.email}"]`).first(),
    ).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  }
});
