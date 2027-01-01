// @ts-check
import { defineConfig } from "astro/config";
import mdx from "@astrojs/mdx";
import { satteri } from "@astrojs/markdown-satteri";
import { fileURLToPath } from "node:url";
import { coursePlugins } from "./src/pipeline/index.ts";

import react from "@astrojs/react";
import tailwindcss from "@tailwindcss/vite";

const REPO_ROOT = fileURLToPath(new URL("..", import.meta.url));

// Where the built courses live. Railway serves them at /cours/ (server.js); GitHub Pages (project site) sets
// SITE_BASE=/learn-academy/cours/ in its workflow. Keep the trailing slash.
const base = process.env.SITE_BASE || "/cours/";
// The Node API server the pages talk to in development (config, flags, AI tutor, auth).
const apiTarget = process.env.API_TARGET || "http://127.0.0.1:3399";

export default defineConfig({
  base,
  // Keep the default ("ignore"): with "always", Astro's dev server answers /api/health itself (404) before the proxy
  // below can forward it. Built pages are directories (/cours/ro/topic/index.html) and all links end with "/".
  build: { format: "directory" },
  devToolbar: { enabled: false },
  integrations: [mdx(), react()],
  markdown: {
    processor: satteri({
      features: { math: true, directive: true, gfm: true },
      mdastPlugins: coursePlugins,
    }),
  },
  vite: {
    // css/tokens.css (and the fonts it references) live at the repo root, shared with the old pages and the admin.
    server: {
      fs: { allow: [REPO_ROOT] },
      // The Node server also serves the repo's static assets (PDF snapshots under /assets).
      proxy: { "/api": { target: apiTarget, changeOrigin: true }, "/assets": { target: apiTarget, changeOrigin: true } },
    },

    plugins: [tailwindcss()],
  },
});