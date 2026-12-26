# Marketplace site

The catalog site for this marketplace, published at <https://ale0078.github.io/ai-marketplace-example/>. It reads `marketplace.json` and `plugins/` at build time and never changes them.

The [site specification](../docs/SITE-SPEC.md) describes how it behaves. You need Node.js 22.23.4 or later.

```bash
npm ci
npm run dev            # the real catalog
npm run dev:fixtures   # a catalog of test plugins, to see every part of the interface
```

| Command | What it does |
| :- | :- |
| `npm run check` | Checks types |
| `npm test` | Runs the unit tests: extractor, search, and commands |
| `npm run test:e2e` | Builds the site from the test catalogs and tests it in Chromium. Run `npx playwright install chromium` once first |
| `npm run build` | Builds the site into `dist/` |

## Publishing

`.github/workflows/site.yml` tests and builds the site on every pull request, and deploys it on every push to `main`. The repository needs one setting: **Settings → Pages → Source → GitHub Actions**.

If you fork or rename the repository, update `site` and `base` in `astro.config.mjs` and `REPO` in `src/config.ts`.
