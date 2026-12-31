import { expect, test } from "@playwright/test";

const pages = [
  {
    path: "/",
    target: ".method-diagram",
    titleEntrance: "set-headline",
    artwork: ".revision-turn .screen-full",
    entrance: /print-interface/,
  },
  {
    path: "/projets/wordcycle/",
    target: ".village-steps",
    titleEntrance: "hero-title-arrive",
    artwork: ".case-hero-art .product-screenshot",
    entrance: "open-deck",
  },
  {
    path: "/projets/patriviz/",
    target: "[data-motion-scene='attribution']",
    titleEntrance: "hero-title-arrive",
    artwork: ".case-hero-art .product-screenshot",
    entrance: "mobile-statement",
  },
];

test("animates the title and artwork when each page opens", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });

  // The regular hero plays after the first visit's full-screen print.
  await page.addInitScript(() =>
    sessionStorage.setItem("portfolio-entry-seen", "1"),
  );
  for (const { path, artwork, entrance, titleEntrance } of pages) {
    await page.goto(path);
    await expect(page.locator(".title-mask > span").first()).toHaveCSS(
      "animation-name",
      titleEntrance,
    );
    await expect(page.locator(artwork).first()).toHaveCSS(
      "animation-name",
      entrance,
    );
  }
});

test("stages the homepage title before both product previews", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");

  const title = page.locator(".title-mask > span").first();
  const firstDuration = parseFloat(
    await title.evaluate(
      (element) => getComputedStyle(element).animationDuration,
    ),
  );
  await page.reload();
  await expect(page.locator("html")).toHaveAttribute("data-returning", "");
  const stages = await page.evaluate(() => {
    const delay = (selector: string) => {
      const target = document.querySelector(selector);
      if (!target) throw new Error("Missing entrance stage: " + selector);
      return parseFloat(getComputedStyle(target).animationDelay);
    };

    return [
      delay(".title-mask:first-child > span"),
      delay(".title-mask:last-child > span"),
      delay(".map-desk"),
      delay(".revision-turn .screen-full"),
    ];
  });
  expect(stages).toEqual([...stages].sort((a, b) => a - b));
  expect(new Set(stages).size).toBe(4);
  const repeatDuration = parseFloat(
    await title.evaluate(
      (element) => getComputedStyle(element).animationDuration,
    ),
  );
  expect(repeatDuration).toBeLessThan(firstDuration);
});

test("opens the study through the destination curtain", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const project = page.getByRole("link", {
    name: "Lire l’étude de cas Wordcycle",
  });
  await project.click();
  await expect(page).toHaveURL("/projets/wordcycle/");
  await expect(page.locator("html")).toHaveAttribute(
    "data-page-transition",
    "",
  );
  await expect(page.locator(".curtain-name")).toHaveText("Wordcycle");
  await expect(page.locator(".product-screenshot").first()).toHaveCSS(
    "view-transition-name",
    "none",
  );
  await expect(page.locator(".curtain-name")).toBeHidden();

  await page.goBack();
  await expect(page).toHaveURL("/");
  await expect(project).toBeVisible();
});

test("retains the curtain when returning to the project index and reopening a cached study", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  for (const selector of [
    ".hero-preview-back",
    ".back-link",
    ".project-art-patriviz",
  ]) {
    await page.locator(selector).click();
    await expect(page.locator("html")).toHaveAttribute(
      "data-page-transition",
      "",
    );
    await expect(page.locator(".curtain-name")).toBeHidden();
  }
  await expect(page).toHaveURL("/projets/patriviz/");
  expect(errors).toEqual([]);
});

test("keeps navigating when a page transition is interrupted", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");

  await page.getByRole("link", { name: /^Découvrir Wordcycle/ }).click();
  await expect(page.locator("html")).toHaveAttribute(
    "data-page-transition",
    "",
  );
  const next = page.locator(".next-study");
  const target = await next.evaluate((link) => {
    if (!(link instanceof HTMLAnchorElement))
      throw new Error("Missing next study link");
    const { href } = link;
    window.location.assign(href);
    return href;
  });
  await expect(page).toHaveURL(target);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();

  await page.goBack();
  await expect(page).toHaveURL("/projets/wordcycle/");
  await page.goForward();
  await expect(page).toHaveURL(target);
  expect(errors).toEqual([]);
});

test("plays the scroll entrance once on each page", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: "no-preference" });

  for (const { path, target } of pages) {
    await page.goto(path);
    const reveal = page.locator(target).first();
    await expect(reveal).toHaveCSS("opacity", "1");
    await expect(reveal).not.toBeInViewport();

    await reveal.evaluate((element) => {
      const observer = new MutationObserver((marks) => {
        const starts = Number(element.getAttribute("data-test-starts") ?? 0);
        element.setAttribute("data-test-starts", String(starts + marks.length));
      });
      observer.observe(element, { attributeFilter: ["data-scene-played"] });
    });
    await reveal.scrollIntoViewIfNeeded();
    await expect(reveal).toHaveAttribute("data-test-starts", "1");
    await expect(reveal).toHaveCSS("transform", "none");

    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await expect(reveal).not.toBeInViewport();
    await reveal.scrollIntoViewIfNeeded();
    await expect(reveal).toBeInViewport();
    await expect(reveal).toHaveCSS("transform", "none");
    await expect(reveal).toHaveAttribute("data-test-starts", "1");
  }
});

test("deals the village cards from a stack without snapping them back", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/projets/wordcycle/");
  const steps = page.locator(".village-steps");
  await page.locator("[data-motion-scene=recall]").scrollIntoViewIfNeeded();
  await expect(page.locator("[data-motion-scene=recall]")).toHaveAttribute(
    "data-scene-played",
    "",
  );
  await steps.evaluate((el) =>
    window.scrollBy({
      top: el.getBoundingClientRect().top - innerHeight + 10,
      behavior: "instant",
    }),
  );
  const spread = () =>
    steps
      .locator(".revision-slip")
      .evaluateAll((cards) =>
        Math.abs(
          cards[cards.length - 1].getBoundingClientRect().left -
            cards[0].getBoundingClientRect().left,
        ),
      );
  await expect(steps).toBeInViewport();
  await expect(steps).not.toHaveAttribute("data-scene-played");
  expect(await spread()).toBeLessThan(1);
  await steps.scrollIntoViewIfNeeded();
  await expect.poll(spread).toBeGreaterThan(30);
});

test("keeps scroll entrances still with reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });

  for (const { path, target } of pages) {
    await page.goto(path);
    await expect(page.locator(".title-mask > span").first()).toHaveCSS(
      "animation-name",
      "none",
    );
    const reveal = page.locator(target).first();
    await reveal.scrollIntoViewIfNeeded();
    await expect(reveal).toBeInViewport();
    await expect(reveal).not.toHaveAttribute("data-scene-played");
    await expect(reveal).toHaveCSS("animation-name", "none");
    await expect(reveal).toHaveCSS("opacity", "1");
  }
});

for (const project of ["wordcycle", "patriviz"] as const) {
  test(`plays the ${project} study after navigation and finishes its scenes at rest`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "no-preference" });
    await page.addInitScript(() => {
      document.addEventListener("animationstart", (event) => {
        const art = event.target;
        if (
          art instanceof Element &&
          art.matches(".case-hero-art > .product-screenshot")
        ) {
          art.toggleAttribute(
            "data-started-under-curtain",
            document.documentElement.hasAttribute("data-curtain"),
          );
        }
      });
    });
    await page.goto("/");
    const link = page.getByRole("link", {
      name:
        "Lire l’étude de cas " +
        (project === "wordcycle" ? "Wordcycle" : "Patriviz"),
    });
    await link.click();
    await expect(
      page.locator(".case-hero-art > .product-screenshot"),
    ).toHaveAttribute("data-started-under-curtain", "");
    await expect(page.locator("html")).not.toHaveAttribute("data-curtain", "");
    await expect(
      page.locator(".case-hero-art .product-screenshot").first(),
    ).toHaveCSS(
      "animation-name",
      project === "wordcycle" ? "open-deck" : "unfold-statement",
    );
    const scene = page.locator(
      project === "wordcycle"
        ? "[data-motion-scene=recall]"
        : "[data-motion-scene=account]",
    );
    await scene.scrollIntoViewIfNeeded();
    await expect(scene).toHaveAttribute("data-scene-played", "");
    const target = scene
      .locator(
        project === "wordcycle"
          ? ".recall-interval"
          : ".account-preview-allocation",
      )
      .first();
    // Motion schedules its native effects on a frame after marking the scene as played.
    await expect
      .poll(() => target.evaluate((el) => el.getAnimations().length))
      .toBeGreaterThan(0);
    await target.evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((anim) => anim.finished));
    });
    await expect(scene).toHaveCSS("transform", "none");
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
    await scene.scrollIntoViewIfNeeded();
    expect(
      await target.evaluate((el) =>
        el.getAnimations().some((a) => a.playState === "running"),
      ),
    ).toBe(false);
  });
}

test("a missing animation bundle leaves the project readable and interactive", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const warning = page.waitForEvent("console", (message) =>
    message.text().includes("Animations indisponibles"),
  );
  await page.route("**/project-motion.*.js", (route) => route.abort());
  await page.goto("/projets/patriviz/");
  await warning;
  const slider = page.getByRole("slider");
  await slider.press("Home");
  await expect(slider).toHaveAttribute("aria-valuetext", /2 janvier 2026/);
  await expect(page.locator(".consolidation .balance strong")).toHaveCSS(
    "opacity",
    "1",
  );
  expect(errors).toEqual([]);
});
