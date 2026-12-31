import { expect, test } from "@playwright/test";

test.use({
  viewport: { width: 390, height: 844 },
  isMobile: true,
  hasTouch: true,
});

test("keeps the first poster through mobile viewport initialization", async ({
  page,
}) => {
  await page.goto("/", { waitUntil: "domcontentloaded" });
  await page.evaluate(() => window.dispatchEvent(new Event("resize")));
  const poster = page.locator(".opening-print");
  await expect(poster).toBeVisible({ timeout: 800 });
  await expect(poster).toBeHidden();
  await page.reload();
  await expect(poster).toBeHidden();
});

test("a single tap on the dashboard plot opens the Patriviz study", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.locator(".hero-preview-back .chart-hit").tap();
  await expect(page).toHaveURL(/\/projets\/patriviz\/$/);
});

test("opens Patriviz from the mobile menu and reads consecutive dates by touch", async ({
  page,
}) => {
  await page.goto("/");
  await page.locator(".mobile-nav summary").tap();
  await page
    .getByRole("navigation", { name: "Navigation mobile" })
    .getByRole("link", { name: "Projets" })
    .tap();
  await page.getByRole("link", { name: "Lire l’étude de cas Patriviz" }).tap();
  await page.getByRole("link", { name: "Comparer les comptes" }).tap();
  const plot = page.locator("[data-plot]");
  await plot.scrollIntoViewIfNeeded();
  const date = page.getByRole("slider", { name: "Date des valorisations" });
  await plot.tap({ position: { x: 10, y: 60 } });
  await expect(date).toHaveAttribute("aria-valuetext", /2 janvier 2026/);
  const width = await plot.evaluate((el) => el.clientWidth);
  await plot.tap({ position: { x: Math.round(width * 0.65), y: 60 } });
  await expect(date).toHaveAttribute("aria-valuetext", /4 mai 2026/);
  await expect(
    page.getByRole("list", { name: "Valeurs au 4 mai 2026" }),
  ).toContainText(/312\s400/);
  await page.getByRole("link", { name: "Tous les projets" }).tap();
  await expect(page).toHaveURL(/\/#projets$/);
});
