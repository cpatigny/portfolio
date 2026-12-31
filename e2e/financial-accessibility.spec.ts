import { expect, test } from "@playwright/test";

test.use({ reducedMotion: "reduce" });
for (const [width, percent] of [
  [320, 125],
  [390, 150],
  [320, 200],
  [390, 200],
]) {
  test(
    "financial readings stay separate at " + width + "px and " + percent + "%",
    async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.goto("/projets/patriviz/");
      await page.addStyleTag({
        content: "html {font-size:" + percent + "% !important}",
      });
      await page.evaluate(() => document.fonts.ready);
      for (const selector of [
        ".consolidation dl",
        ".ledger dl",
        ".comparison-legend",
      ]) {
        const rows = page.locator(selector);
        const overlaps = await rows.evaluate((list) => {
          const boxes = Array.from(list.querySelectorAll("dd,strong"), (item) =>
            item.getBoundingClientRect(),
          );
          return boxes.some(
            (box, i) => i > 0 && box.top < boxes[i - 1].bottom - 1,
          );
        });
        expect(overlaps, selector).toBe(false);
      }
      const overflow = await page
        .locator(".ledger-sum,.comparison-legend,.consolidation,.ledger-body")
        .evaluateAll((items) =>
          items.map((item) => item.scrollWidth - item.clientWidth),
        );
      expect(Math.max(...overflow)).toBeLessThanOrEqual(1);
    },
  );
}

test("closing the comparison restores the latest accessible value and keeps filters in sync", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/projets/patriviz/");
  const slider = page.getByRole("slider");
  await slider.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", /2 janvier 2026/);
  await slider.press("Escape");
  await expect(page.locator("[data-reading-date]")).toHaveText(
    /12 juillet 2026/,
  );
  await expect(slider).toHaveAttribute(
    "aria-valuetext",
    /12 juillet 2026.*331\s500/,
  );
  await page.getByRole("checkbox", { name: "CTO Fortuneo" }).check();
  await expect(slider).toHaveAttribute(
    "aria-valuetext",
    /CTO Fortuneo.*50\s300/,
  );
});
