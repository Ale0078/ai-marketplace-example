import { defineConfig, devices } from '@playwright/test';

// Builds the real output twice, from the test catalogs, and serves it under the GitHub Pages base path.
const server = (fixture: string, port: number) => ({
  command: `npx astro build --outDir test-results/site-${fixture} && npx astro preview --outDir test-results/site-${fixture} --port ${port} --ignore-lock`,
  env: { MARKETPLACE_ROOT: `tests/fixtures/${fixture}` },
  url: `http://localhost:${port}/ai-marketplace-example/`,
  reuseExistingServer: false,
});

export default defineConfig({
  testDir: 'tests/e2e',
  // Kept apart from the builds above, because Playwright empties this directory when it starts.
  outputDir: 'test-results/playwright',
  forbidOnly: Boolean(process.env.CI),
  use: { ...devices['Desktop Chrome'], baseURL: 'http://localhost:4401/ai-marketplace-example/', trace: 'retain-on-failure' },
  webServer: [server('full', 4401), server('empty', 4402)],
});
