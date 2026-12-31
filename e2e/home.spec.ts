import { expect, test } from "@playwright/test";
import { siteConfig } from "../src/config/site";
import { studyPaths } from "./study-paths";

test("presents the portfolio and a direct contact path", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle(
    "Clément Patigny — développeur web indépendant",
  );
  await expect(
    page.getByRole("heading", {
      level: 1,
      name: "Des sites web qui donnent envie.",
    }),
  ).toBeVisible();
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(
    page.getByRole("link", { name: /écrire un e-mail/i }),
  ).toHaveAttribute("href", `mailto:${siteConfig.email}`);
  await expect(page.getByText(siteConfig.email, { exact: true })).toBeVisible();

  await page.keyboard.press("Tab");
  await expect(
    page.getByRole("link", { name: "Aller au contenu" }),
  ).toBeFocused();
});

test("copies the contact address from the keyboard", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/#contact");
  const copy = page.getByRole("button", { name: "Copier l’adresse e-mail" });
  await copy.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("status").filter({ hasText: "Adresse copiée." }),
  ).toBeVisible();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe(
    siteConfig.email,
  );
  await expect(copy).toBeFocused();
});

test("lists every study and opens the Wordcycle review", async ({ page }) => {
  await page.goto("/");
  const projectCards = page.locator(".project-card");
  const studyLinks = await projectCards
    .getByRole("link", { name: /Lire l’étude de cas/ })
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(studyLinks.sort()).toEqual([...studyPaths].sort());
  const wordcycle = projectCards.filter({
    has: page.getByRole("heading", { name: "Wordcycle" }),
  });
  const patriviz = projectCards.filter({
    has: page.getByRole("heading", { name: "Patriviz" }),
  });
  await expect(wordcycle).toContainText("Le besoin.");
  await expect(wordcycle).toContainText("La réponse.");
  const wordcycleCover = wordcycle.getByRole("img", {
    name: /Capture de la démo Wordcycle/,
  });
  await wordcycleCover.scrollIntoViewIfNeeded();
  await expect(wordcycleCover).toBeVisible();
  await expect
    .poll(() =>
      wordcycleCover.evaluate(
        (image) => (image as HTMLImageElement).naturalWidth,
      ),
    )
    .toBeGreaterThan(0);
  await expect(
    wordcycle.getByRole("link", { name: /essayer la démo/i }),
  ).toHaveAttribute("target", "_blank");
  await expect(
    patriviz.getByRole("link", { name: /essayer la démo/i }),
  ).toHaveAttribute("href", "https://patriviz.com/demo");
  await wordcycle.getByRole("link", { name: /lire l’étude de cas/i }).click();
  await expect(page).toHaveURL(/\/projets\/wordcycle\/?$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "Wordcycle",
  );
  await expect(
    page.getByRole("link", { name: /essayer l’atelier/i }),
  ).toHaveAttribute("href", "#wordcycle-atelier");
  await expect(
    page.getByRole("link", { name: /essayer la démo/i }),
  ).toHaveAttribute("href", "https://wordcycle.vercel.app/demo");

  const review = page.getByRole("region", {
    name: "Carte de révision Wordcycle",
  });
  const front = review.getByRole("button", { name: /Afficher la réponse/ });
  const remembered = review.getByRole("button", { name: "Je savais" });
  await expect(remembered).toBeDisabled();
  await front.focus();
  await page.keyboard.press("Enter");
  await expect(
    review.getByRole("button", { name: /Avoir hâte de/ }),
  ).toHaveAttribute("aria-expanded", "true");
  await remembered.click();
  await expect(review.getByRole("status")).toContainText(
    "Rappel en lecture espacé",
  );
  await expect(remembered).toBeHidden();
  const reset = review.getByRole("button", { name: "Réessayer" });
  await expect(reset).toBeFocused();
  await expect(page.locator("[data-recall-label]")).toHaveText(
    "Rappel plus tard",
  );
  await reset.click();
  await expect(page.locator("[data-recall-label]")).toHaveText("À essayer");
  await expect(front).toBeFocused();
  await expect(remembered).toBeDisabled();
});

test("visitors can explore the Patriviz comparison", async ({ page }) => {
  await page.goto("/projets/patriviz/");
  await expect(page).toHaveURL(/\/projets\/patriviz\/?$/);
  await expect(
    page.getByRole("link", { name: "Comparer les comptes" }),
  ).toHaveAttribute("href", "#patriviz-comparateur");
  await expect(
    page.getByRole("link", { name: /voir la démo/i }),
  ).toHaveAttribute("href", "https://patriviz.com/demo");
  const comparison = page.getByRole("region", {
    name: "Évolution du patrimoine",
  });
  const values = comparison.getByRole("list", { name: /Valeurs au/ });
  const pea = comparison.getByRole("checkbox", { name: "PEA Bourse Direct" });
  const life = comparison.getByRole("checkbox", {
    name: "Assurance-vie Linxea Spirit",
  });
  const cto = comparison.getByRole("checkbox", { name: "CTO Fortuneo" });
  await expect(pea).toBeChecked();
  await expect(life).toBeChecked();
  await expect(cto).not.toBeChecked();
  await expect(comparison.locator('[data-line="pea"]')).toBeVisible();
  await expect(comparison.locator('[data-line="life"]')).toBeVisible();
  await expect(values.getByText(/79\s850/)).toBeVisible();
  await expect(values.getByText(/128\s450/)).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const layout = () =>
    page.locator(".case-feature-patriviz").evaluate((section) => {
      const bounds = section.getBoundingClientRect();
      return {
        height: bounds.height,
        headingOffset:
          section.querySelector("h2")!.getBoundingClientRect().top - bounds.top,
      };
    });
  const initial = await layout();
  await pea.uncheck();
  await cto.check();
  await expect(comparison.locator('[data-line="pea"]')).toBeHidden();
  await expect(comparison.locator('[data-line="life"]')).toBeVisible();
  await expect(comparison.locator('[data-line="cto"]')).toBeVisible();
  await expect(values.getByText(/331\s500/)).toBeVisible();
  expect(await layout()).toEqual(initial);

  const date = comparison.getByRole("slider", {
    name: "Date des valorisations",
  });
  const firstObservation = comparison.locator("[data-observation]").first();
  await comparison.locator("[data-plot]").hover({ position: { x: 2, y: 30 } });
  await expect(firstObservation).toBeVisible();
  await expect(firstObservation.getByText(/289\s950/)).toBeVisible();
  await expect(firstObservation.getByText(/43\s900/)).toBeVisible();
  await expect(firstObservation.getByText("PEA Bourse Direct")).toBeHidden();
  await firstObservation.locator(".chart-tooltip").hover();
  await expect(firstObservation).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(firstObservation).toBeHidden();
  await date.focus();
  await date.press("End");
  await expect(date).toHaveAttribute(
    "aria-valuetext",
    /12 juillet 2026.*331\s500/,
  );
  await date.press("Home");
  await expect(date).toHaveAttribute(
    "aria-valuetext",
    /2 janvier 2026.*289\s950/,
  );
  expect(await layout()).toEqual(initial);
});

for (const width of [1440, 1024, 375, 320]) {
  test(`Wordcycle feedback keeps the section steady at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/projets/wordcycle/");
    await page.evaluate(() => document.fonts.ready);

    const review = page.getByRole("region", {
      name: "Carte de révision Wordcycle",
    });
    const layout = () =>
      page
        .getByRole("region", { name: /retourner la carte/i })
        .evaluate((section) => ({
          height: section.getBoundingClientRect().height,
          copyOffset:
            section.querySelector("h2")!.getBoundingClientRect().top -
            section.getBoundingClientRect().top,
        }));
    const initial = await layout();
    const front = review.getByRole("button", { name: /Afficher la réponse/ });
    const reset = review.getByRole("button", { name: "Réessayer" });

    for (const [label, feedback] of [
      ["Je savais", "Rappel en lecture espacé"],
      ["J’avais oublié", "Rappel en lecture rapproché"],
    ] as const) {
      await front.click();
      await review.getByRole("button", { name: label }).click();
      await expect(review.getByRole("status")).toContainText(feedback);
      await expect(reset).toBeFocused();
      expect(await layout()).toEqual(initial);
      await reset.click();
      expect(await layout()).toEqual(initial);
    }
  });
}

test("renders a helpful 404 page", async ({ page }) => {
  const response = await page.goto("/adresse-inconnue");

  expect(response?.status()).toBe(404);
  await expect(
    page.getByRole("heading", { level: 1, name: "404" }),
  ).toBeVisible();
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute(
    "content",
    "noindex, nofollow",
  );
  await page.getByRole("link", { name: /retour à l’accueil/i }).click();
  await expect(page).toHaveURL("/");
});

test("fits a small mobile viewport", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/");

  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  const overflows = await page.evaluate(
    () => document.documentElement.scrollWidth > window.innerWidth,
  );
  expect(overflows).toBe(false);
  const menu = page.locator(".mobile-nav summary");
  const navigation = page.getByRole("navigation", {
    name: "Navigation mobile",
  });
  await menu.click();
  await expect(navigation).toBeVisible();
  await navigation.getByRole("link", { name: "Projets" }).press("Escape");
  await expect(navigation).toBeHidden();
  await expect(menu).toBeFocused();
  await menu.press("Enter");
  await navigation.getByRole("link", { name: "Me contacter" }).click();
  await expect(page).toHaveURL("/#contact");
  await expect(navigation).toBeHidden();
  await expect(page.getByText(siteConfig.email, { exact: true })).toBeVisible();
});

test("connects each service to a concrete example", async ({ page }) => {
  await page.goto("/#services");
  await page.getByRole("link", { name: "L’Atelier de Wordcycle" }).click();
  await expect(page).toHaveURL(/wordcycle\/#wordcycle-atelier$/);
  await page
    .getByRole("navigation", { name: "Navigation principale" })
    .getByRole("link", { name: "Accueil" })
    .click();
  await expect(page).toHaveURL("/");
});

test("reopens the mobile navigation during its exit and dismisses it from outside", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const menu = page.locator(".mobile-nav");
  const trigger = menu.locator("summary");
  await trigger.click();
  const panel = menu.locator("nav");
  await panel.evaluate(async (el) =>
    Promise.all(el.getAnimations().map((anim) => anim.finished)),
  );
  await trigger.click();
  await expect(menu).toHaveAttribute("data-closing", "");
  await trigger.click();
  await expect(menu).not.toHaveAttribute("data-closing", "");
  await expect(panel).toBeVisible();
  await page.locator(".brand").dispatchEvent("pointerdown");
  await expect(panel).toBeHidden();
});

test("the next-study links cycle through the published studies", async ({
  page,
}) => {
  await page.goto(studyPaths[0]);
  const visited: string[] = [];
  while (visited.length < studyPaths.length) {
    visited.push(new URL(page.url()).pathname);
    await page.locator(".next-study").click();
  }
  expect(visited.sort()).toEqual([...studyPaths].sort());
  await expect(page).toHaveURL(studyPaths[0]);
});
