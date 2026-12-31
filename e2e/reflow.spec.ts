import { expect, test } from "@playwright/test";
import { studyPaths } from "./study-paths";

test("shows both project previews in the first mobile viewport", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.evaluate(() => document.fonts.ready);

  const previews = page.locator(".hero-preview .screen-full img");
  await expect(previews).toHaveCount(2);
  for (const preview of await previews.all()) {
    await expect(preview).toBeInViewport({ ratio: 0.5 });
  }
});

test("keeps hero and project actions together on a phone", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });

  for (const path of ["/", ...studyPaths]) {
    await page.goto(path);
    await page.evaluate(() => document.fonts.ready);

    for (const group of await page
      .locator(".action-row, .project-links")
      .all()) {
      const actions = await group.getByRole("link").evaluateAll((links) =>
        links.map((link) => {
          const { top, height } = link.getBoundingClientRect();
          return { top, height };
        }),
      );
      expect(actions.length).toBeGreaterThan(0);
      for (const action of actions) {
        expect(action.top).toBeCloseTo(actions[0].top);
        expect(action.height).toBeGreaterThanOrEqual(44);
      }
    }
  }
});

for (const width of [320, 768, 1024]) {
  test(`all pages fit at ${width}px with enlarged text`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    for (const path of ["/", ...studyPaths, "/introuvable/"]) {
      await page.goto(path);
      await page.addStyleTag({
        content: "html { font-size: 200% !important }",
      });
      await page.evaluate(() => document.fonts.ready);
      const layout = await page.evaluate(() => {
        const title = document.querySelector("h1");
        const range = document.createRange();
        if (title) range.selectNodeContents(title);
        const titleBounds = range.getBoundingClientRect();
        return {
          width: document.documentElement.scrollWidth,
          titleFits:
            titleBounds.left >= 0 && titleBounds.right <= innerWidth + 1,
        };
      });
      expect(layout, path).toEqual({ width, titleFits: true });
    }
  });
}

for (const viewport of [
  { width: 390, height: 844 },
  { width: 1920, height: 1080 },
]) {
  test(`aligns contact and study anchors at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.emulateMedia({ reducedMotion: "reduce" });
    for (const [path, id] of [
      ["/", "contact"],
      ["/projets/patriviz/", "patriviz-comparateur"],
      ["/projets/wordcycle/", "wordcycle-atelier"],
    ]) {
      await page.goto(path);
      await page.evaluate(() => document.fonts.ready);
      await page.locator(`main a[href="#${id}"]`).first().click();
      await expect
        .poll(() =>
          page
            .locator("#" + id)
            .evaluate((el) => Math.abs(el.getBoundingClientRect().top)),
        )
        .toBeLessThan(2);
    }
  });
}

test("shows each whole product screen at its native proportions", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [390, 1024, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const screens = page.locator(".studio-proofs .screen-full img");
    for (const screen of await screens.all()) {
      const measured = await screen.evaluate(async (node) => {
        if (!(node instanceof HTMLImageElement))
          throw new Error("Missing product image");
        await node.decode();
        const rect = node.getBoundingClientRect();
        return {
          ratio: rect.width / rect.height,
          native: node.naturalWidth / node.naturalHeight,
          x: rect.left,
          end: rect.right,
        };
      });
      expect(measured.ratio).toBeCloseTo(measured.native, 2);
      expect(measured.x).toBeGreaterThanOrEqual(0);
      expect(measured.end).toBeLessThanOrEqual(width);
    }
  }
});

test("keeps the deck alongside both Wordcycle screens on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const stage = page.locator(".session-print");
  const board = stage.locator(".session-board");
  const review = stage.locator(".session-review");
  await stage.scrollIntoViewIfNeeded();
  await expect(board).toBeInViewport();
  await expect(review).toBeInViewport();
  const deckBox = await stage.locator(".printed-stack").boundingBox();
  const boardBox = await board.boundingBox();
  expect(boardBox!.width).toBeGreaterThan(180);
  expect(deckBox!.x + deckBox!.width).toBeLessThan(boardBox!.x);
});
