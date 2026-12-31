import { defineConfig } from "@playwright/test";

// Only public, read-only probes. Never run the interactive suite against production.
export default defineConfig({
  testDir: "./e2e",
  testMatch: ["**/sharing.spec.ts", "**/production.check.ts"],
  use: { baseURL: "https://clementpatigny.com", javaScriptEnabled: false },
  retries: 1,
  workers: 1,
});
