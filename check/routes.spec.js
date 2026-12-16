/**
 * Live route check: every address the hub answers for, on a real deploy.
 *
 *   CHECK_ORIGIN=https://<deploy>.netlify.app npm run check:routes
 *
 * Run it on a deploy before the cutover, and on https://davesgeektools.com (the
 * default) after. It needs HeroQuest live at dgt-hq with its folders under /hq/.
 */
import { expect, test } from '@playwright/test';

const SITE = 'https://davesgeektools.com';
const ORIGIN = (process.env.CHECK_ORIGIN ?? SITE).replace(/\/+$/, '');
/** Netlify marks deploy previews noindex. Right for them, wrong for the real site. */
const isPreview = new URL(ORIGIN).hostname.includes('--');

const AD_HOSTS = ['googlesyndication.com', 'doubleclick.net', 'adservice.google.com', 'fundingchoicesmessages.google.com', 'googleadservices.com', 'adtrafficquality.google'];
/** HQ's GA4 uses this one for analytics, not ads. */
const NOT_ADS = ['stats.g.doubleclick.net'];
const isAd = (url) => {
  const host = new URL(url).hostname;
  return !NOT_ADS.includes(host) && AD_HOSTS.some((h) => host === h || host.endsWith(`.${h}`));
};

const path = (url) => new URL(url).pathname;
const locs = (xml) => [...xml.matchAll(/<loc>\s*(.*?)\s*<\/loc>/g)].map((m) => m[1]);

/** Open a page and collect failed same-site requests and ad requests. */
async function visit(page, url) {
  const failed = [];
  const ads = [];
  page.on('request', (r) => { if (isAd(r.url())) ads.push(r.url()); });
  page.on('response', (r) => { if (r.status() >= 400 && r.url().startsWith(ORIGIN)) failed.push(`${r.status()} ${r.url()}`); });
  const response = await page.goto(ORIGIN + url, { waitUntil: 'load' });
  await page.waitForLoadState('networkidle', { timeout: 10_000 }).catch(() => {});
  return { response, failed, ads };
}

test.describe('the hub', () => {
  test('/ is the landing page', async ({ page }) => {
    const { response, failed, ads } = await visit(page, '/');
    expect(response.status()).toBe(200);
    expect(path(page.url())).toBe('/');
    await expect(page.getByRole('heading', { level: 1, name: "Dave's Geek Tools" })).toBeVisible();
    expect(response.headers()['content-security-policy']).toContain("frame-ancestors 'none'");
    if (!isPreview) expect(response.headers()['x-robots-tag'] ?? '').not.toContain('noindex');
    expect(failed).toEqual([]);
    expect(ads).toEqual([]);
  });

  test('ads.txt is the AdSense line, with no redirect', async ({ request }) => {
    const r = await request.get(`${ORIGIN}/ads.txt`, { maxRedirects: 0 });
    expect(r.status()).toBe(200);
    expect(r.headers()['content-type']).toContain('text/plain');
    expect((await r.text()).trim()).toBe('google.com, pub-5649533259965088, DIRECT, f08c47fec0942fa0');
  });

  test('robots.txt lists both sitemaps', async ({ request }) => {
    const text = await (await request.get(`${ORIGIN}/robots.txt`)).text();
    expect(text).toContain(`Sitemap: ${SITE}/sitemap.xml`);
    expect(text).toContain(`Sitemap: ${SITE}/scavenger-hunt/sitemap.xml`);
  });

  test('the sitemap index and every sitemap in it answer', async ({ request }) => {
    const index = await (await request.get(`${ORIGIN}/sitemap.xml`)).text();
    expect(index).toContain('<sitemapindex');
    expect(locs(index)).toHaveLength(3);
    for (const url of locs(index)) {
      const r = await request.get(ORIGIN + path(url));
      expect(r.status(), url).toBe(200);
      const pages = locs(await r.text());
      expect(pages.length, url).toBeGreaterThan(0);
      expect(pages.filter((p) => !p.startsWith(`${SITE}/`)), url).toEqual([]);
    }
  });

  test('an unknown address is a real 404', async ({ page }) => {
    const response = await page.goto(`${ORIGIN}/no/such/page`);
    expect(response.status()).toBe(404);
    // The hub's own page: HQ's not-found page has the same heading.
    await expect(page.getByRole('link', { name: "Go to Dave's Geek Tools" })).toBeVisible();
  });
});

test.describe('old addresses', () => {
  const MOVES = [
    ['/hq', '/hq/player-select/'],
    ['/hq/', '/hq/player-select/'],
    ['/HQ/playerSelect/', '/hq/player-select/'],
    ['/HQ/monsterChart/', '/hq/monster-chart/'],
    ['/player/', '/hq/player/'],
    // Characters saved on players' devices point at pictures like this one.
    ['/img/icons/monsters/swordsman.png', '/hq/img/icons/monsters/swordsman.png'],
  ];
  for (const [from, to] of MOVES) {
    test(`${from} ends at ${to}`, async ({ request }) => {
      const r = await request.get(ORIGIN + from);
      expect(r.status()).toBe(200);
      expect(r.url()).toBe(ORIGIN + to);
    });
  }
});

test.describe('HeroQuest', () => {
  test('every page in its sitemap loads whole, with no ads', async ({ browser, request }) => {
    test.setTimeout(10 * 60_000);
    const r = await request.get(`${ORIGIN}/hq/sitemap.xml`);
    expect(r.status(), '/hq/sitemap.xml').toBe(200);
    for (const url of locs(await r.text())) {
      const page = await browser.newPage();
      const { response, failed, ads } = await visit(page, path(url));
      expect.soft(response.status(), url).toBe(200);
      expect.soft(failed, url).toEqual([]);
      expect.soft(ads, url).toEqual([]);
      expect.soft(response.headers()['content-security-policy'] ?? '', url).not.toContain("default-src 'none'");
      if (!isPreview) expect.soft(response.headers()['x-robots-tag'] ?? '', url).not.toContain('noindex');
      expect.soft(page.url().startsWith(`${ORIGIN}/hq/`), page.url()).toBe(true);
      await page.close();
    }
  });
});

test.describe('the scavenger hunt', () => {
  for (const url of ['/scavenger-hunt', '/scavenger-hunt/']) {
    test(`${url} loads without a loop`, async ({ page }) => {
      const { response, failed } = await visit(page, url);
      expect(response.status()).toBe(200);
      expect(failed).toEqual([]);
      expect(path(page.url())).toBe('/scavenger-hunt/');
      expect(response.headers()['content-security-policy'] ?? '').not.toContain("default-src 'none'");
      if (!isPreview) expect(response.headers()['x-robots-tag'] ?? '').not.toContain('noindex');
    });
  }
});
