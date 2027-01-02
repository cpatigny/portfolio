// @ts-check
import { URL } from "node:url";
import { defineConfig } from "astro/config";

import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import tailwindcss from "@tailwindcss/vite";

// https://astro.build/config
export default defineConfig({
  site: "https://clementpatigny.com",
  integrations: [
    react(),
    sitemap({
      filter: (url) =>
        !["/mentions-legales/", "/confidentialite/", "/retractation/"].includes(
          new URL(url).pathname,
        ),
    }),
  ],

  vite: {
    plugins: [tailwindcss()],
  },
});
