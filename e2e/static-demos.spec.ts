import { expect, test } from "@playwright/test";

test.use({ javaScriptEnabled: false });

test("reads the Wordcycle examples without inactive exercises", async ({
  page,
}) => {
  await page.goto("/projets/wordcycle/");
  const exercise = page.locator("[data-sentence-demo]");
  await expect(
    exercise.getByText("I look forward to seeing you."),
  ).toBeVisible();
  await expect(exercise.getByRole("button")).toHaveCount(0);
  await expect(
    page.locator("[data-wordcycle-demo]").getByRole("button"),
  ).toHaveCount(0);
});

test("reads the Patriviz legend without offering unavailable filters", async ({
  page,
}) => {
  await page.goto("/projets/patriviz/");
  const graph = page.locator("[data-patriviz-demo]");
  await expect(graph.getByText("PEA Bourse Direct").last()).toBeVisible();
  await expect(graph.getByRole("checkbox")).toHaveCount(0);
  await expect(graph.getByRole("slider")).toHaveCount(0);
});
