import { expect, test } from "@playwright/test";

for (const accepted of [true, false])
  test(`review, correction and recovery (accepted=${accepted})`, async ({
    page,
  }) => {
    const keys: string[] = [];
    await page.route("https://challenges.cloudflare.com/**", (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: 'window.turnstile={render(el,options){options.callback("test");return "widget"},remove(){}}',
      }),
    );
    await page.route("**/api/retractation", (route) => {
      if (route.request().method() === "GET")
        return route.fulfill({ json: { siteKey: "test" } });
      const data = route.request().postDataJSON();
      keys.push(data.key);
      return route.fulfill(
        keys.length === 1
          ? { status: 503 }
          : {
              json: {
                id: "RET-test",
                received: Date.UTC(2027, 0, 2, 22, 58),
                accepted,
              },
            },
      );
    });
    await page.route(
      "**/api/retractation",
      (route) => route.fulfill({ status: 503 }),
      { times: 1 },
    );
    await page.goto("/retractation");
    await expect(page.locator("meta[name=robots]")).toHaveAttribute(
      "content",
      /noindex/,
    );
    await page.getByLabel("Prénom").fill("Élodie");
    await page.getByLabel("Nom", { exact: true }).fill("Dupré");
    await page.getByLabel("Devis ou contrat").fill("DEV-1");
    await page
      .getByLabel(/Adresse e-mail de réception/)
      .fill("client@example.com");
    const review = page.getByRole("button", {
      name: "Vérifier ma déclaration",
    });
    await review.click();
    await expect(page.getByRole("status")).toContainText(
      "Vérification indisponible",
    );
    await page.getByText("Relancer la vérification").click();
    await expect(
      page.getByRole("button", { name: "Confirmer la rétractation" }),
    ).toBeEnabled();
    await page.getByText("Modifier mes informations").click();
    await page.getByLabel("Devis ou contrat").fill("DEV-2");
    await review.click();
    await expect(page.getByText("DEV-2")).toBeVisible();
    expect(keys).toHaveLength(0);
    const confirm = page.getByRole("button", {
      name: "Confirmer la rétractation",
    });
    await confirm.click();
    await expect(page.getByRole("status")).toContainText("Impossible");
    await confirm.click();
    await expect(
      page.getByText(/Votre déclaration a bien été reçue/),
    ).toBeFocused();
    await expect(page.locator("#receipt")).toContainText("23:58:00");
    await expect(page.locator("#receipt")).toContainText(
      accepted ? "accepté par" : "retardé",
    );
    await page.emulateMedia({ media: "print" });
    await expect(page.getByText(/Cet accusé atteste/)).toBeVisible();
    await expect(page.locator("#receipt time")).toHaveAttribute(
      "datetime",
      "2027-01-02T22:58:00.000Z",
    );
    await expect(page.getByText("DEV-2")).toBeVisible();
    await expect(page.locator("#print")).toBeHidden();
    await expect(page.getByRole("contentinfo")).toHaveCount(0);
    await page.emulateMedia({ media: "screen" });
    expect(keys).toHaveLength(2);
    expect(keys[1]).toBe(keys[0]);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
    ).toBe(true);
  });

test("keeps email fallback available without scripts", async ({ browser }) => {
  const page = await browser.newPage({
    javaScriptEnabled: false,
    viewport: { width: 320, height: 700 },
  });
  await page.goto("/retractation/");
  await expect(page.locator("aside a[href^='mailto:']")).toBeVisible();
  await expect(page.locator("form")).toBeHidden();
  await page.close();
});
