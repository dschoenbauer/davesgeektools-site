import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';

const PAGES = [
  { name: 'landing page', path: '/', title: "Dave's Geek Tools", status: 200 },
  { name: 'not-found page', path: '/no/such/page', title: "Page not found | Dave's Geek Tools", status: 404 },
];

for (const { name, path, title, status } of PAGES) {
  test.describe(name, () => {
    test('loads cleanly, with nothing from another site', async ({ page, baseURL }) => {
      const problems = [];
      const outside = [];
      page.on('request', (r) => { if (!r.url().startsWith(baseURL)) outside.push(r.url()); });
      page.on('response', (r) => { if (r.status() >= 400 && !r.request().isNavigationRequest()) problems.push(`${r.status()} ${r.url()}`); });
      page.on('pageerror', (e) => problems.push(e.message));
      // CSP violations are reported as console errors. The page's own 404 is too, so skip that one.
      page.on('console', (m) => { if (m.type() === 'error' && !m.location().url.endsWith(path)) problems.push(m.text()); });

      const response = await page.goto(path, { waitUntil: 'networkidle' });
      expect(response.status()).toBe(status);
      await expect(page).toHaveTitle(title);
      expect(problems).toEqual([]);
      expect(outside).toEqual([]);
      expect(await page.context().cookies()).toEqual([]);
    });

    test('uses its own fonts and shows Hank', async ({ page }) => {
      await page.goto(path, { waitUntil: 'networkidle' });
      const loaded = await page.evaluate(() => [...document.fonts].filter((f) => f.status === 'loaded').map((f) => f.family.replace(/"/g, '')));
      expect(loaded.sort()).toEqual(['Caprasimo', 'Nunito Sans']);
      expect(await page.locator('img.hank').evaluate((img) => img.complete && img.naturalWidth > 0)).toBe(true);
    });

    test('passes axe', async ({ page }) => {
      await page.goto(path);
      const { violations } = await new AxeBuilder({ page }).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(', ')}`)).toEqual([]);
    });

    test('does not scroll sideways', async ({ page }) => {
      await page.goto(path, { waitUntil: 'networkidle' });
      const extra = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
      expect(extra).toBe(0);
    });

    test('has no inline styles or scripts', async ({ page }) => {
      await page.goto(path);
      await expect(page.locator('[style], style, script')).toHaveCount(0);
    });
  });
}

test.describe('the app cards', () => {
  test.beforeEach(({ page }) => page.goto('/'));

  test('the two live apps are the only links, HeroQuest first', async ({ page }) => {
    const links = await page.getByRole('link').evaluateAll((all) => all.map((a) => [a.textContent, a.getAttribute('href')]));
    expect(links).toEqual([
      ['HeroQuest Player Companion', '/hq/player-select/'],
      ['Scavenger Hunt Builder', '/scavenger-hunt/'],
    ]);
  });

  test('the headings run in order', async ({ page }) => {
    const headings = await page.getByRole('heading').evaluateAll((all) => all.map((h) => `${h.tagName} ${h.textContent}`));
    expect(headings).toEqual([
      "H1 Dave's Geek Tools",
      'H2 What are you playing?',
      'H3 HeroQuest Player Companion',
      'H3 Scavenger Hunt Builder',
      'H3 Minecraft',
      'H3 Family games',
    ]);
  });

  test('cards stay inside the page margin', async ({ page }) => {
    const spill = await page.locator('.card, .soon').evaluateAll((all) => all.map((el) => {
      const main = el.closest('main');
      const edge = main.getBoundingClientRect().right - parseFloat(getComputedStyle(main).paddingRight);
      return Math.max(el.getBoundingClientRect().right, el.getBoundingClientRect().left + el.scrollWidth) - edge;
    }));
    for (const px of spill) expect(px).toBeLessThan(0.5);
  });

  test('a click anywhere on a card opens the app', async ({ page }) => {
    await page.locator('.card--hunt .card-art').click({ force: true });
    await expect(page).toHaveURL(/\/scavenger-hunt\/$/);
  });

  test('keyboard focus is visible around the whole card', async ({ page }) => {
    await page.keyboard.press('Tab');
    const link = page.getByRole('link', { name: 'HeroQuest Player Companion' });
    await expect(link).toBeFocused();
    const ring = await link.evaluate((a) => {
      const s = getComputedStyle(a, '::after');
      return `${s.outlineStyle} ${s.outlineWidth}`;
    });
    expect(ring).toBe('solid 4px');
  });
});
