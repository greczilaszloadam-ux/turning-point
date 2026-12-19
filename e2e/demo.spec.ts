import {expect, test} from '@playwright/test';

test.describe('synthetic demo smoke test', () => {
  test.beforeEach(async ({page}) => {
    // Only the local dev server: no YouTube, fonts or other network calls.
    await page.route('**/*', route => ['localhost', '127.0.0.1'].includes(new URL(route.request().url()).hostname) ? route.continue() : route.abort());
    // Skip the first-visit tour so it does not cover the page.
    await page.addInitScript(() => localStorage.setItem('tp.tour.v1', 'seen'));
  });

  test('loads the demo, explains a moment and opens the film session', async ({page}) => {
    await page.goto('/');
    await expect(page.locator('#series')).toContainText('Blue Demo vs Red Demo');
    await expect(page.locator('footer')).toContainText('SYNTHETIC');

    const rows = page.locator('button.moment-row');
    await expect(rows.nth(2)).toBeVisible();
    await rows.first().click();

    const why = page.locator('details.explanation').first();
    await why.locator('summary').click();
    await expect(why).toContainText('Rule fired');

    await page.getByRole('button', {name: 'Play film session'}).click();
    const film = page.locator('dialog.film');
    await expect(film).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(film).toBeHidden();
  });

  test('replay live and compare open from the toolbar', async ({page}) => {
    await page.goto('/');
    await page.getByRole('button', {name: 'Replay live'}).click();
    await expect(page.getByRole('heading', {name: /Replay live/})).toBeVisible();
    await page.getByRole('button', {name: 'Next turning point'}).click();
    // Skips to 15 s before the first turning point.
    await expect(page.locator('.replay-clock')).not.toHaveText('00:00');
    await page.keyboard.press('Escape');

    await page.getByRole('button', {name: 'Compare', exact: true}).click();
    await expect(page.locator('.compare-table')).toBeVisible();
  });
});
