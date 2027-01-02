import { defineConfig, devices } from "@playwright/test";

const previewURL = "http://127.0.0.1:4375";
const externalURL = process.env.PLAYWRIGHT_TEST_BASE_URL;

export default defineConfig({
  testDir: "./e2e",
  use: {
    baseURL: externalURL || previewURL,
  },
  projects: [
    {
      name: "firefox",
      testMatch: [
        "**/visitor-journey.spec.ts",
        "**/financial-accessibility.spec.ts",
        "**/withdrawal.spec.ts",
      ],
      use: { ...devices["Desktop Firefox"] },
    },
    { name: "chromium", use: { ...devices["Desktop Chrome"] } },
    {
      name: "webkit-mobile",
      testMatch: [
        "**/mobile-journey.spec.ts",
        "**/visitor-journey.spec.ts",
        "**/withdrawal.spec.ts",
      ],
      use: { ...devices["iPhone 13"] },
    },
  ],
  webServer: externalURL
    ? undefined
    : {
        command:
          "npm run astro -- build && npm run preview -- --host 127.0.0.1 --port 4375",
        url: previewURL,
        reuseExistingServer: false,
        timeout: 120_000,
      },
});
