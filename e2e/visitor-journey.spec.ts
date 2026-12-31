import { expect, test, type Locator } from "@playwright/test";
import { siteConfig } from "../src/config/site";

test.use({ reducedMotion: "reduce" });

function activationFor(hasTouch: boolean) {
  return (item: Locator) => (hasTouch ? item.tap() : item.click());
}

test("reviews, resets and rebuilds a Wordcycle sentence", async ({
  page,
  hasTouch,
}) => {
  const activate = activationFor(hasTouch);
  await page.goto("/projets/wordcycle/");
  const card = page.locator("[data-card]");
  await activate(card);
  await activate(page.getByRole("button", { name: "Je savais" }));
  await activate(page.getByRole("button", { name: "Réessayer" }));
  await expect(card).toHaveAttribute("aria-expanded", "false");
  const exercise = page.getByRole("region", {
    name: "Reconstruire une phrase",
  });
  const bank = exercise.getByRole("group", { name: "Mots disponibles" });
  for (const word of ["I", "look", "forward", "to", "seeing", "you."]) {
    await activate(bank.getByRole("button", { name: word, exact: true }));
  }
  await activate(exercise.getByRole("button", { name: "Vérifier" }));
  await expect(exercise.getByRole("status")).toContainText(
    "phrase est correcte",
  );
  await activate(exercise.getByRole("button", { name: "Effacer" }));
  await expect(bank.getByRole("button")).toHaveCount(6);
});

test("reaches the other study and contact without motion", async ({ page }) => {
  await page.goto("/projets/wordcycle/");
  await page.getByRole("link", { name: "Voir Patriviz" }).click();
  await expect(page).toHaveURL(/\/projets\/patriviz\/$/);
  await expect(
    page.getByRole("link", { name: "Écrire un e-mail" }),
  ).toHaveAttribute("href", "mailto:" + siteConfig.email);
  await page
    .getByRole("navigation", { name: "Pied de page" })
    .getByRole("link", { name: "Accueil" })
    .click();
  await expect(page).toHaveURL("/");
  await expect(page.locator(".opening-print")).toBeHidden();
});
