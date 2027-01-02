import { expect, test, type Page } from "@playwright/test";
import { studyPaths } from "./study-paths";
import { siteConfig } from "../src/config/site";
import axe from "axe-core";

declare global {
  interface Window {
    axe: typeof axe;
  }
}

async function accessibilityIssues(page: Page) {
  return page.evaluate(async () => {
    const report = await window.axe.run({
      runOnly: {
        type: "tag",
        values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"],
      },
    });
    return report.violations.map(({ id, nodes }) => ({
      id,
      targets: nodes.map(({ target }) => target),
    }));
  });
}

for (const path of [
  "/",
  ...studyPaths,
  siteConfig.legal,
  siteConfig.privacy,
  "/retractation/",
  "/introuvable/",
]) {
  test(`checks accessibility on ${path}`, async ({ page }) => {
    await page.goto(path);
    await page.addScriptTag({ content: axe.source });
    expect(await accessibilityIssues(page)).toEqual([]);
  });
}

test("checks accessibility with the Wordcycle answer visible", async ({
  page,
}) => {
  await page.goto("/projets/wordcycle/");
  await page.getByRole("button", { name: /Afficher la réponse/ }).click();
  await page.addScriptTag({ content: axe.source });
  expect(await accessibilityIssues(page)).toEqual([]);
});

test("checks accessibility with the Patriviz tooltip visible", async ({
  page,
}) => {
  await page.goto("/projets/patriviz/");
  await page.getByRole("slider", { name: "Date des valorisations" }).focus();
  await page.addScriptTag({ content: axe.source });
  expect(await accessibilityIssues(page)).toEqual([]);
});

test("the skip link continues keyboard navigation inside the main content", async ({
  page,
}) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Aller au contenu" }),
  ).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);
  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Voir mes projets" }),
  ).toBeFocused();
});

test("the main CTA keyboard outline contrasts with its background", async ({
  page,
}) => {
  await page.goto("/");
  const cta = page.getByRole("link", { name: "Voir mes projets" });
  await cta.focus();
  const contrast = await cta.evaluate((element) => {
    function luminance(color: string) {
      return (color.match(/\d+/g) ?? []).reduce((value, channel, index) => {
        const s = Number(channel) / 255;
        const linear = s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
        return value + linear * ([0.2126, 0.7152, 0.0722][index] ?? 0);
      }, 0);
    }
    const outline = luminance(getComputedStyle(element).outlineColor);
    const surface = luminance(getComputedStyle(document.body).backgroundColor);
    return (
      (Math.max(outline, surface) + 0.05) / (Math.min(outline, surface) + 0.05)
    );
  });
  expect(contrast).toBeGreaterThanOrEqual(3);
});

test("keyboard focus reaches the first case link without a scrolling delay", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  await page.locator(".hero-preview-back").focus();
  await page.keyboard.press("Tab");
  const link = page.getByRole("link", {
    name: "Lire l’étude de cas Wordcycle",
  });
  await expect(link).toBeFocused();
  const inside = await link.evaluate((element) => {
    const { top, bottom } = element.getBoundingClientRect();
    return top >= 0 && bottom <= innerHeight;
  });
  expect(inside).toBe(true);
});

test("reads the Patriviz cover with arrow keys without losing the study link", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const link = page.locator(".hero-preview-back");
  const readings = page.getByRole("table", {
    name: "Patrimoine fictif dans Patriviz",
  });
  await expect(readings.getByRole("row")).toHaveCount(13);
  await link.focus();
  await link.press("ArrowLeft");
  await expect(page.locator("[data-quote-status]")).toContainText(
    /juin 2026.*321\s050/,
  );
  await link.press("ArrowRight");
  await expect(link.locator("[data-quote-value]:visible")).toContainText(
    /331\s500/,
  );
  await link.press("Enter");
  await expect(page).toHaveURL(/projets\/patriviz\/$/);
});
