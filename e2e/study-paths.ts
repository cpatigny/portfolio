import { readdirSync } from "node:fs";

// Discover the authored routes independently so a missing homepage link is detectable.
export const studyPaths = readdirSync(
  new URL("../src/pages/projets/", import.meta.url),
)
  .filter((file) => file.endsWith(".astro"))
  .map((file) => "/projets/" + file.slice(0, -".astro".length) + "/");
