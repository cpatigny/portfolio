import { expect, test } from "@playwright/test";

test("the Wordcycle brace reaches both ends after its entrance", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1920, height: 900 });
  await page.goto("/#projets");
  const phrase = page.locator('[data-motion-scene="phrase"]');
  await phrase.scrollIntoViewIfNeeded();
  await expect(phrase).toHaveAttribute("data-scene-played", "");
  await expect(phrase.locator(".translation")).toHaveCSS("transform", "none");
  // Stroke geometry alone cannot detect an ancestor clipping the right arm.
  await expect(phrase.locator("svg")).toHaveCSS(
    "clip-path",
    /^(none|inset\(0(?:%|px)(?: 0(?:%|px)){0,3}\))$/,
  );
  const ends = await phrase
    .locator("svg path")
    .evaluate((path: SVGPathElement) =>
      [0.05, 0.9].map((fraction) =>
        path.isPointInStroke(
          path.getPointAtLength(path.getTotalLength() * fraction),
        ),
      ),
    );
  expect(ends).toEqual([true, true]);
});

test.describe("printed project illustrations", () => {
  test.use({ javaScriptEnabled: false, reducedMotion: "reduce" });

  test("folds the portfolio example to phone size with the keyboard", async ({
    page,
  }) => {
    await page.goto("/#services");
    const control = page.getByRole("checkbox", { name: "Aperçu téléphone" });
    const sheet = page.locator(".sample-sheet");
    const width = () =>
      sheet.evaluate((el) => el.getBoundingClientRect().width);
    const wide = await width();
    await control.focus();
    await control.press("Space");
    expect(await width()).toBeLessThan(wide * 0.6);
    await expect(sheet.getByText("Me contacter")).toBeVisible();
    await control.press("Space");
    expect(await width()).toBeCloseTo(wide);
  });

  test("each consolidation line starts opposite its account on desktop and mobile", async ({
    page,
  }) => {
    await page.goto("/projets/patriviz/#releve");
    const diagram = page.locator(".consolidation");
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      const offsets = await diagram.evaluate((element) => {
        const amounts = element.querySelectorAll("dd");
        return Array.from(element.querySelectorAll("path"), (path, i) => {
          const matrix = path.getScreenCTM();
          if (!matrix) throw new Error("Expected a visible account curve");
          const start = path.getPointAtLength(0).matrixTransform(matrix);
          const amount = amounts[i].getBoundingClientRect();
          return Math.abs(start.y - amount.top - amount.height / 2);
        });
      });
      expect(offsets).toHaveLength(4);
      for (const offset of offsets) expect(offset).toBeLessThan(1);
    }
  });

  test("opens either annotated product directly with the keyboard", async ({
    page,
  }) => {
    for (const project of ["Wordcycle", "Patriviz"]) {
      await page.goto("/");
      const link = page
        .locator(".studio-proofs")
        .getByRole("link", { name: new RegExp(project) });
      await link.focus();
      await page.keyboard.press("Enter");
      await expect(page).toHaveURL("/projets/" + project.toLowerCase() + "/");
    }
  });

  test("moves the same three holdings between separate rows and one total", async ({
    page,
  }) => {
    await page.goto("/projets/patriviz/");
    const control = page.getByRole("checkbox", {
      name: "Réunir les positions",
    });
    const bars = page.locator(".holding");
    const bounds = () =>
      bars.evaluateAll((nodes) =>
        nodes.map((node) => {
          const { x, y, width } = node.getBoundingClientRect();
          return { x, y, width };
        }),
      );
    await control.uncheck();
    const rows = await bounds();
    expect(new Set(rows.map((r) => r.y)).size).toBe(3);
    await control.check();
    const joined = await bounds();
    for (const [i, bar] of joined.entries()) {
      expect(bar.y).toBeCloseTo(joined[0].y, 0);
      expect(bar.width).toBeCloseTo(rows[i].width, 1);
    }
    for (const [i, bar] of joined.slice(1).entries()) {
      expect(bar.x).toBeCloseTo(joined[i].x + joined[i].width, 0);
    }
  });

  test("can mask a Wordcycle expression and inspect a Patriviz deduction without scripts", async ({
    page,
  }) => {
    await page.goto("/projets/wordcycle/");
    const mask = page.getByRole("checkbox", { name: "Masquer l’expression" });
    await mask.focus();
    await page.keyboard.press("Space");
    await expect(page.locator(".cloze-expression")).toBeHidden();
    await page.keyboard.press("Space");
    await expect(page.locator(".cloze-expression")).toBeVisible();

    await page.goto("/projets/patriviz/");
    const total = page.getByRole("radio", { name: "Total", exact: true });
    await expect(total).toBeChecked();
    await total.focus();
    await page.keyboard.press("ArrowLeft");
    await expect(
      page.getByRole("radio", { name: "Frais", exact: true }),
    ).toBeChecked();
    await expect(page.locator(".bridge-reading:visible")).toContainText(
      /47\s?185\s?€\s*→\s*46\s?700\s?€/,
    );
  });
});

test("method steps begin at the same x as their number after playback", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const method = page.locator(".method-diagram");
  await method.scrollIntoViewIfNeeded();
  await expect(method).toHaveAttribute("data-scene-played", "");
  const offsets = await method.evaluate(async (root) => {
    const track = root.querySelector("svg")!;
    await Promise.all(track.getAnimations().map((anim) => anim.finished));
    const matrix = track.getScreenCTM()!;
    return Array.from(root.querySelectorAll(".method-index"), (number, index) =>
      Math.abs(
        new DOMPoint(index * 100, index * 10).matrixTransform(matrix).x -
          number.getBoundingClientRect().left,
      ),
    );
  });
  for (const offset of offsets) expect(offset).toBeLessThan(1);
});

test("Patriviz cover reads a date on hover and still opens the study", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const plate = page.locator(".hero-preview-back .map-desk");
  await plate.hover({ position: { x: 5, y: 30 } });
  await expect(plate.locator(".quotation")).toHaveCSS("opacity", "0");
  const image = await plate.evaluate((el) => {
    const { width, height } = el.getBoundingClientRect();
    return { width, height };
  });
  const readAt = (fraction: number) =>
    plate.hover({
      position: {
        x: image.width * fraction,
        y: image.height * 0.72,
      },
    });
  await readAt(0.265);
  await expect(plate.locator(".quotation")).toHaveCSS("opacity", "1");
  await expect(plate.locator("[data-quote-value]:visible")).toContainText(
    /265\s?350/,
  );
  await readAt(0.52);
  await expect(plate.locator("[data-quote-value]:visible")).toContainText(
    /301\s?800/,
  );
  // The endpoint marker extends past the time axis. Follow it into the callout.
  await plate.hover({
    position: { x: image.width * 0.6805, y: image.height * 0.595 },
  });
  await expect(plate.locator(".quotation")).toHaveCSS("opacity", "1");
  await expect(plate.locator("[data-quote-value]:visible")).toContainText(
    /331\s?500/,
  );
  await readAt(0.86);
  await expect(plate.locator(".quotation")).toHaveCSS("opacity", "1");
  await page.mouse.move(0, 0);
  await expect(plate.locator(".quotation")).toHaveCSS("opacity", "0");
  await plate.click({
    position: { x: image.width * 0.675, y: image.height * 0.72 },
  });
  await expect(page).toHaveURL(/\/projets\/patriviz\/$/);
});
