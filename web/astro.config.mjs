// @ts-check
import { defineConfig } from 'astro/config';

// Static output: zero JS by default, only the hero island ships script.
// Tailwind v4 runs through PostCSS (postcss.config.mjs).
// Deploys as-is to Vercel or GitHub Pages.
export default defineConfig({
  output: 'static',
  build: { inlineStylesheets: 'auto' },
});
