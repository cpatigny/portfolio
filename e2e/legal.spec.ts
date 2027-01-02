import { expect, test } from "@playwright/test";
import { siteConfig } from "../src/config/site";

test.use({ javaScriptEnabled: false, viewport: { width: 320, height: 720 } });

test("legal information is reachable from the footer without scripts", async ({
  page,
  request,
}) => {
  const sitemap = await (await request.get("/sitemap-0.xml")).text();
  await page.goto("/");
  for (const [label, path, transition = label] of [
    ["Mentions légales", siteConfig.legal],
    ["Confidentialité", siteConfig.privacy],
    ["Se rétracter d’un contrat", siteConfig.withdrawal, "Rétractation"],
  ]) {
    await page
      .getByRole("contentinfo")
      .getByRole("link", { name: label })
      .click();
    await expect(page).toHaveURL(path);
    await expect(page.locator(".curtain-name")).toHaveText(transition);
    await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
      "content",
      /noindex/,
    );
    expect(sitemap).not.toContain(path);
    await expect(
      page.locator(`main a[href="mailto:${siteConfig.email}"]`).first(),
    ).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(320);
  }
});

test("consumers can reach the CM2C complaint form without scripts", async ({
  page,
}) => {
  await page.goto(siteConfig.legal);
  const link = page.getByRole("link", { name: /Déclarer un litige/ });
  await expect(link).toBeVisible();
  await expect(link).toHaveAttribute(
    "href",
    "https://www.cm2c.net/declarer-un-litige.php",
  );
});
