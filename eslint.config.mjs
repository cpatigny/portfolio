import js from "@eslint/js";
import tseslint from "typescript-eslint";
import astro from "eslint-plugin-astro";
import playwright from "eslint-plugin-playwright";
import vitest from "@vitest/eslint-plugin";

export default [
  {
    ignores: [
      ".agents/**",
      ".claude/**",
      "dist/**",
      ".wrangler/**",
      ".astro/**",
      "coverage/**",
      "playwright-report/**",
      "test-results/**",
    ],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  ...astro.configs.recommended,
  ...astro.configs["jsx-a11y-recommended"],
  {
    files: ["e2e/**/*.ts"],
    ...playwright.configs["flat/recommended"],
  },
  {
    files: ["src/**/*.test.ts"],
    plugins: { vitest },
    rules: vitest.configs.recommended.rules,
  },
];
