import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

// For GitHub Pages set SITE_URL=https://<user>.github.io and BASE_PATH=/<repo>
export default defineConfig({
  site: process.env.SITE_URL,
  base: process.env.BASE_PATH || "/",
  compressHTML: true, // keeps the spaces between text and tags across line breaks
  integrations: [react()],
  vite: { plugins: [tailwindcss()] },
});
