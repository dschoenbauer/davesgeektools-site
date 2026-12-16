import { defineConfig, devices } from '@playwright/test';

// Live route check: `npm run check:routes`. Not part of CI.
// CHECK_ORIGIN picks the deploy to check (default https://davesgeektools.com).
export default defineConfig({
  testDir: './check',
  workers: 2,
  retries: 1,
  timeout: 60_000,
  reporter: 'list',
  use: { ...devices['Desktop Chrome'], trace: 'retain-on-failure' },
});
