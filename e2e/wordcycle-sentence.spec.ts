import { expect, test } from "@playwright/test";

test("rebuilds, corrects and clears a sentence in the Wordcycle atelier", async ({
  page,
}) => {
  await page.goto("/projets/wordcycle/");
  const exercise = page.getByRole("region", {
    name: "Reconstruire une phrase",
  });
  const bank = exercise.getByRole("group", { name: "Mots disponibles" });
  const answer = exercise.getByRole("group", { name: "Votre phrase" });
  const verify = exercise.getByRole("button", { name: "Vérifier" });
  const status = exercise.getByRole("status");
  await expect(verify).toBeDisabled();

  for (const word of ["I", "forward", "look", "to", "seeing", "you."]) {
    await bank.getByRole("button", { name: word, exact: true }).press("Enter");
  }
  await verify.click();
  await expect(status).toContainText("à partir du mot 2");
  await expect(answer).not.toHaveAttribute("data-complete", "");
  const first = answer.getByRole("button", { name: "I", exact: true });
  const misplaced = answer.getByRole("button", {
    name: "forward",
    exact: true,
  });
  await expect(first).toHaveAttribute("data-result", "correct");
  await expect(first).toBeDisabled();
  await expect(misplaced).toHaveAttribute("data-result", "incorrect");
  await expect(misplaced).toBeFocused();
  await misplaced.press("Enter");
  await expect(
    bank.getByRole("button", { name: "forward", exact: true }),
  ).toBeFocused();
  await expect(first).toHaveAttribute("data-result", "correct");

  await exercise.getByRole("button", { name: "Effacer" }).click();
  await expect(answer.getByRole("button")).toHaveCount(0);
  for (const word of ["I", "look", "forward", "to", "seeing", "you."]) {
    await bank.getByRole("button", { name: word, exact: true }).click();
  }
  await verify.click();
  await expect(status).toContainText("phrase est correcte");

  await expect(answer.locator('[data-result="correct"]')).toHaveCount(6);
  await expect(exercise.getByRole("button", { name: "Effacer" })).toBeFocused();
  await expect(answer).toHaveAttribute("data-complete", "");
  await exercise.getByRole("button", { name: "Effacer" }).press("Enter");
  await expect(answer).not.toHaveAttribute("data-complete", "");
  await expect(bank.getByRole("button")).toHaveCount(6);
});

test("drags Wordcycle tiles between trays and reorders the sentence", async ({
  page,
}) => {
  await page.goto("/projets/wordcycle/");
  const exercise = page.getByRole("region", {
    name: "Reconstruire une phrase",
  });
  const bank = exercise.getByRole("group", { name: "Mots disponibles" });
  const answer = exercise.getByRole("group", { name: "Votre phrase" });
  await exercise.scrollIntoViewIfNeeded();

  await bank.getByRole("button", { name: "look", exact: true }).dragTo(answer, {
    targetPosition: { x: 10, y: 30 },
  });
  await expect(
    answer.getByRole("button", { name: "look", exact: true }),
  ).toBeVisible();
  await bank.getByRole("button", { name: "I", exact: true }).dragTo(answer, {
    targetPosition: { x: 10, y: 30 },
  });
  await expect(answer.getByRole("button")).toHaveText(["I", "look"]);
  await answer.getByRole("button", { name: "I", exact: true }).dragTo(answer, {
    targetPosition: { x: 180, y: 26 },
  });
  await expect(answer.getByRole("button")).toHaveText(["look", "I"]);
  await answer.getByRole("button", { name: "look", exact: true }).dragTo(bank);
  await expect(answer.getByRole("button")).toHaveText(["I"]);
  await expect(
    bank.getByRole("button", { name: "look", exact: true }),
  ).toBeVisible();
});
