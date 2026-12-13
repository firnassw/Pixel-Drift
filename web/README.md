# Pixel Drift — website

Landing page for the Pixel Drift Chrome new-tab extension.

**Stack:** Astro (static output, zero JS by default — only the hero canvas/clock island ships script) + TypeScript + Tailwind CSS v4. Fonts self-hosted via Fontsource, scene screenshots as WebP in `public/scenes/`.

Why not Next.js/React: a landing page needs no SSR or app state; Astro ships near-zero JS, so it loads faster and deploys anywhere static (Vercel, GitHub Pages).

```sh
npm install
npm run dev     # local dev
npm run build   # static output in dist/
```
