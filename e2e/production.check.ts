import { expect, test } from "@playwright/test";
import { studyPaths } from "./study-paths";

test("the public sitemap includes every study and unknown URLs return 404", async ({
  request,
  baseURL,
}) => {
  const index = await request.get("/sitemap-index.xml");
  await expect(index).toBeOK();
  const sitemap = new URL("/sitemap-0.xml", baseURL);
  expect(await index.text()).toContain(sitemap.href);
  const response = await request.get(sitemap.pathname);
  await expect(response).toBeOK();
  const xml = await response.text();
  for (const path of ["/", ...studyPaths])
    expect(xml).toContain("<loc>" + new URL(path, baseURL).href + "</loc>");
  expect((await request.get("/introuvable/")).status()).toBe(404);
});

for (const demo of [
  "https://wordcycle.vercel.app/demo",
  "https://patriviz.com/demo",
]) {
  test("the public demo responds at " + demo, async ({ request }) => {
    const response = await request.get(demo, { timeout: 15000 });
    await expect(response).toBeOK();
    expect(response.headers()["content-type"]).toContain("text/html");
  });
}
