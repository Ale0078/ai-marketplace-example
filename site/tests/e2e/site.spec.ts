import { expect, test } from '@playwright/test';

test('goes from a search to a plugin page to a bundle', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write']);
  await page.goto('./');
  await expect(page.getByRole('status')).toHaveText('5 plugins');

  await page.getByRole('searchbox').fill('I need a skill for code review');
  const first = page.locator('.card').first();
  await expect(first.getByRole('heading')).toHaveText('review-code');
  await expect(first).toContainText('Installs with code-review');
  await expect(page).toHaveURL(/\?q=I\+need/);

  await first.getByRole('link', { name: 'review-code', exact: true }).click();
  await expect(page).toHaveURL(/\/ai-marketplace-example\/plugins\/code-review\/#skill-review-code$/);
  await expect(page.locator('#skill-review-code')).toHaveAttribute('open', '');
  await page.getByRole('button', { name: 'Copy: 2. Install the plugin' }).click();
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('/plugin install code-review@ai-marketplace-example');

  await page.getByRole('button', { name: 'Add to bundle' }).click();
  await page.getByRole('link', { name: 'Bundle (1)' }).click();
  await expect(page.locator('#me-command')).toContainText('claude plugin install code-review@ai-marketplace-example');
  await page.getByRole('button', { name: 'For my team' }).click();
  await expect(page.locator('#team-command')).toContainText('--scope project');
  await page.getByRole('button', { name: 'Remove code-review' }).click();
  await expect(page.getByRole('heading', { name: 'No plugins picked yet' })).toBeVisible();
});

test('restores a search from the URL', async ({ page }) => {
  await page.goto('./?q=review&type=agent');
  await expect(page.getByRole('button', { name: 'Agents' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('.card')).toHaveCount(1);
});

test('opens a shared bundle without changing the saved one', async ({ page }) => {
  await page.goto('./plugins/release-notes/');
  await page.getByRole('button', { name: 'Add to bundle' }).click();
  await page.goto('./bundle/?plugins=code-review,test-runner,old-linter');
  await expect(page.getByRole('heading', { name: 'Shared bundle' })).toBeVisible();
  await expect(page.locator('#unknown')).toContainText('old-linter');
  await page.getByRole('button', { name: 'Remove test-runner' }).click();
  await expect(page.locator('#picked li')).toHaveCount(1);
  await page.getByRole('link', { name: 'Open my bundle' }).click();
  await expect(page.locator('#picked li')).toHaveText(/release-notes/);
});

test('explains no matches, Cyrillic, and a failed download', async ({ page }) => {
  await page.goto('./?q=kubernetes&type=hook');
  await expect(page.getByRole('heading', { name: 'Nothing matches that search' })).toBeVisible();
  await page.getByRole('searchbox').fill('рев’ю коду');
  await expect(page.getByRole('heading', { name: 'Search works in English' })).toBeVisible();

  await page.route('**/search-index.json', (route) => route.abort());
  await page.goto('./');
  await expect(page.getByRole('heading', { name: 'Search didn’t load' })).toBeVisible();
  await page.unroute('**/search-index.json');
  await page.getByRole('button', { name: 'Try again' }).click();
  await expect(page.locator('.card')).toHaveCount(5);
});

test('explains an empty catalog, with or without a query', async ({ page }) => {
  await page.goto('http://localhost:4402/ai-marketplace-example/');
  await expect(page.getByRole('heading', { name: 'No plugins yet' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Read CONTRIBUTING.md' })).toBeVisible();
  await page.getByRole('searchbox').fill('review');
  await expect(page.getByRole('heading', { name: 'No plugins yet' })).toBeVisible();
  await expect(page.locator('.card')).toHaveCount(0);
});

test('does not run code from the catalog, or load anything from another site', async ({ page, baseURL }) => {
  const outside: string[] = [];
  page.on('request', (r) => { if (!r.url().startsWith(new URL('/', baseURL).href)) outside.push(r.url()); });
  for (const path of ['./?q=hostile', './plugins/hostile-readme/', './plugins/code-review/', './bundle/?plugins=hostile-readme,<img src=x onerror=window.pwned=1>']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => 'pwned' in window)).toBe(false);
  }
  expect(outside).toEqual([]);
});

test('has no broken links or missing files under the base path', async ({ page, request }) => {
  const missing: string[] = [];
  page.on('response', (r) => { if (r.status() >= 400) missing.push(r.url()); });
  const links = new Set<string>();
  for (const path of ['./', './bundle/', './plugins/code-review/', './plugins/api-docs/']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    const found = await page.locator('a').evaluateAll((all) => all.map((a) => (a as HTMLAnchorElement).href));
    found.filter((l) => l.startsWith('http://localhost')).forEach((l) => links.add(l.split('#')[0] ?? l));
  }
  for (const link of links) if (!(await request.get(link)).ok()) missing.push(link);
  expect(missing).toEqual([]);
});

test('fits a 360 px screen in both themes', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  for (const path of ['./', './plugins/code-review/', './bundle/?plugins=code-review,api-docs']) {
    await page.goto(path);
    await page.waitForLoadState('networkidle');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(360);
  }
  await page.getByRole('button', { name: 'Dark theme' }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveClass('dark');
});
