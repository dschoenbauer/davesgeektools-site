/** The files the domain depends on, checked as text. No browser needed. */
import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

test.beforeEach(({}, testInfo) => {
  test.skip(testInfo.project.name !== 'desktop', 'Same files at every screen size');
});

test('ads.txt is exactly the AdSense line', () => {
  expect(read('public/ads.txt')).toBe('google.com, pub-5649533259965088, DIRECT, f08c47fec0942fa0\n');
});

test('robots.txt allows everything and lists both sitemaps', () => {
  const lines = read('public/robots.txt').split('\n');
  expect(lines).toContain('Allow: /');
  expect(lines.filter((l) => l.startsWith('Disallow'))).toEqual([]);
  expect(lines.filter((l) => l.startsWith('Sitemap:'))).toEqual([
    'Sitemap: https://davesgeektools.com/sitemap.xml',
    'Sitemap: https://davesgeektools.com/scavenger-hunt/sitemap.xml',
  ]);
});

test('the sitemap index lists the hub and each product', () => {
  const locs = [...read('public/sitemap.xml').matchAll(/<loc>(.*?)<\/loc>/g)].map((m) => m[1]);
  expect(locs).toEqual([
    'https://davesgeektools.com/sitemap-hub.xml',
    'https://davesgeektools.com/hq/sitemap.xml',
    'https://davesgeektools.com/scavenger-hunt/sitemap.xml',
  ]);
});

test('the redirect rules are the agreed ones, proxies first', () => {
  const rules = read('public/_redirects').split('\n').filter((l) => l && !l.startsWith('#')).map((l) => l.split(/\s+/));
  expect(rules).toEqual([
    ['/scavenger-hunt/*', 'https://dgt-scavenger-hunt.netlify.app/scavenger-hunt/:splat', '200!'],
    ['/hq/*', 'https://dgt-hq.netlify.app/hq/:splat', '200!'],
    ['/HQ/*', 'https://dgt-hq.netlify.app/HQ/:splat', '200!'],
    ['/player/*', '/hq/player/:splat', '301'],
    ['/img/*', '/hq/img/:splat', '301'],
  ]);
});

test('no hub folder gets in the way of a product or an old address', () => {
  for (const path of ['img', 'hq', 'HQ', 'scavenger-hunt', 'player']) expect(existsSync(new URL(`../public/${path}`, import.meta.url)), path).toBe(false);
});

test('headers stay on the hub, and the pages carry the same policy', () => {
  const toml = read('netlify.toml');
  expect([...toml.matchAll(/^\s*for = "(.*)"/gm)].map((m) => m[1])).toEqual(['/', '/hub/*']);
  const header = toml.match(/Content-Security-Policy = "(.*)"/)[1];
  expect(header).not.toContain('unsafe');
  for (const page of ['index.html', '404.html']) {
    const meta = read(`public/${page}`).match(/http-equiv="Content-Security-Policy" content="(.*?)"/)[1];
    // frame-ancestors only works as a header.
    expect(`${meta}; frame-ancestors 'none'`).toBe(header);
  }
});

test('no em dashes in what visitors read', () => {
  for (const page of ['index.html', '404.html']) expect(read(`public/${page}`)).not.toContain('\u2014');
});
