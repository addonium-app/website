// @ts-check
import { defineConfig } from "astro/config";

// Static site served from GitHub Pages at https://addonium.app.
export default defineConfig({
  site: "https://addonium.app",
  output: "static",
  trailingSlash: "ignore",
});
