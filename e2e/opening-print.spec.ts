import { expect, test } from "@playwright/test";

test("plays in a newly opened tab even when its opener has seen the intro", async ({
  page,
}) => {
  await page.goto("/");
  const popup = page.waitForEvent("popup");
  await page.evaluate(() => {
    window.open(location.origin);
  });
  const tab = await popup;
  await expect(tab.locator(".opening-print")).toBeVisible({ timeout: 2000 });
  await tab.reload();
  await expect(tab.locator(".opening-print")).toBeHidden();
});

test("waits for the first visit to become visible before starting", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(document, "visibilityState", {
      configurable: true,
      value: "hidden",
    });
  });
  await page.goto("/");
  const poster = page.locator(".opening-print");
  await expect(poster).toBeHidden();
  await page.evaluate(() => {
    Reflect.deleteProperty(document, "visibilityState");
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(poster).toBeVisible({ timeout: 2000 });
  await expect(poster).toBeHidden();
});

test("the first poster hands both screens to the hero and stays gone on return", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const poster = page.locator(".opening-print");
  await expect(poster).toBeVisible();
  await expect(poster.locator("img")).toHaveCount(2);
  await expect(poster).toBeHidden();
  await page.locator(".hero-preview-back").click();
  await expect(page).toHaveURL(/\/projets\/patriviz\/$/);
  await page.goBack();
  await expect(page).toHaveURL("/");
  await expect(poster).toBeHidden();
  await page.reload();
  await expect(poster).toBeHidden();
});

test("the first keyboard action goes straight through to the skip link", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.locator(".opening-print")).toBeVisible();
  await page.keyboard.press("Tab");
  await expect(page.locator(".opening-print")).toBeHidden();
  await expect(
    page.getByRole("link", { name: "Aller au contenu" }),
  ).toBeFocused();
});

for (const reducedMotion of ["reduce", "no-preference"] as const) {
  test(`bypasses the poster on ${reducedMotion === "reduce" ? "reduced motion" : "a direct anchor"}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion });
    await page.goto(reducedMotion === "reduce" ? "/" : "/#projets");
    await expect(page.locator(".opening-print")).toBeHidden();
    await expect(page.locator(".opening-print img")).toHaveCount(0);
  });
}

test("the poster passes its typeset phrase, card and plotted line to the live hero", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/", { waitUntil: "domcontentloaded" });
  const poster = page.locator(".opening-print");
  const frames = await poster.evaluate((el) => {
    const animations = el.getAnimations({ subtree: true });
    const seek = (time: number) => {
      for (const animation of animations) {
        animation.pause();
        animation.currentTime = time;
      }
    };
    const titles = Array.from(el.querySelectorAll(".display-word"));
    const answer = el.querySelector(".face i")!;
    seek(640);
    const headline = titles
      .map((title) => title.textContent?.trim().replace(/\s+/g, " "))
      .join(" ");
    const initialAnswer = getComputedStyle(answer).opacity;
    seek(1000);
    const titlesRetired = titles.every(
      (title) => getComputedStyle(title).visibility === "hidden",
    );
    seek(1400);
    const matrix = (selector: string) =>
      getComputedStyle(el.querySelector(selector)!).transform;
    const maskTracksLine =
      matrix(".mask-position") === matrix(".pen-position") &&
      matrix(".pen-position") !== "none";
    const developing = getComputedStyle(
      el.querySelector(".develop")!,
    ).clipPath.includes("opening-develop");
    seek(2095);
    const paper = el.querySelector(".reverse img")!.getBoundingClientRect();
    const screen = document
      .querySelector(".card-desk img")!
      .getBoundingClientRect();
    const stroke = (scope: ParentNode, selector: string) => {
      const path = scope.querySelector<SVGPathElement>(selector)!;
      return path
        .getPointAtLength(path.getTotalLength())
        .matrixTransform(path.getScreenCTM()!);
    };
    const arrival = stroke(el, ".pen"),
      destination = stroke(document, ".valuation path");
    return {
      headline,
      initialAnswer,
      titlesRetired,
      maskTracksLine,
      developing,
      cardError: Math.hypot(paper.x - screen.x, paper.y - screen.y),
      penError: Math.hypot(
        arrival.x - destination.x,
        arrival.y - destination.y,
      ),
    };
  });
  expect(frames.headline).toBe("De l’idée à l’écran.");
  expect(frames.initialAnswer).toBe("0");
  expect(frames.titlesRetired).toBe(true);
  expect(frames.maskTracksLine).toBe(true);
  expect(frames.developing).toBe(true);
  expect(frames.cardError).toBeLessThan(2);
  expect(frames.penError).toBeLessThan(2);
});

test("a missing handoff target leaves the hero links available", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.route("/", async (route) => {
    const response = await route.fetch();
    const html = await response.text();
    await route.fulfill({
      response,
      body: html.replace('data-intro-screen="wordcycle"', ""),
    });
  });
  await page.goto("/");
  await expect(page.locator(".opening-print")).toBeHidden();
  await page.locator(".hero-preview-front").click();
  await expect(page).toHaveURL(/\/projets\/wordcycle\/$/);
  expect(errors).toEqual([]);
});
