import { defineConfig, devices } from '@playwright/test';
import * as os from 'node:os';
import { env } from './src/config/env';

export default defineConfig({
  testDir: './tests',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: process.env.CI ? 2 : 0,
  workers: process.env.CI ? 2 : undefined,
  timeout: 30_000,
  expect: { timeout: 5_000 },
  // Commit in the HTML report: its "Copy prompt" button hands it to an AI agent together with
  // the error and the ARIA snapshot (test-results/**/error-context.md). The local diff stays
  // out: uncommitted changes could hold sensitive values if a local report is shared.
  captureGitInfo: { commit: true, diff: false },

  reporter: [
    ['list'],
    ['html', { outputFolder: 'playwright-report', open: 'never' }],
    [
      'allure-playwright',
      {
        resultsDir: 'allure-results',
        detail: true,
        suiteTitle: true,
        environmentInfo: {
          ENV: env.envName,
          BASE_URL: env.baseUrl,
          OS: `${os.platform()} ${os.release()}`,
          NODE: process.version,
        },
        categories: [
          // Playwright messages are multiline ("Timeout 5000ms exceeded.\nCall log: ..."): [\s\S] crosses newlines.
          { name: 'Timeouts', messageRegex: '[\\s\\S]*(Timeout|timed out)[\\s\\S]*' },
          {
            name: 'Locator issues',
            messageRegex:
              '[\\s\\S]*(waiting for locator|strict mode violation|intercepts pointer events)[\\s\\S]*',
          },
          { name: 'Product defects', matchedStatuses: ['failed'] },
          { name: 'Test defects', matchedStatuses: ['broken'] },
        ],
        links: {
          issue: { urlTemplate: `${env.issueTrackerUrl}/%s`, nameTemplate: 'Issue %s' },
          tms: { urlTemplate: `${env.tmsUrl}/%s`, nameTemplate: 'TC %s' },
        },
      },
    ],
  ],

  use: {
    baseURL: env.baseUrl,
    testIdAttribute: 'data-test',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
    video: 'retain-on-failure',
    actionTimeout: 10_000,
    navigationTimeout: 30_000,
  },

  // Luma keeps users and cart in localStorage: every test starts anonymous and
  // prepares its own state (see src/fixtures). Add a setup project + storageState
  // only if a shared session is needed.
  projects: [
    // HTTP only: no browser or device; the `request` fixture uses the global baseURL.
    { name: 'api', testDir: './tests/api' },
    { name: 'chromium', testDir: './tests/e2e', use: { ...devices['Desktop Chrome'] } },
    { name: 'firefox', testDir: './tests/e2e', use: { ...devices['Desktop Firefox'] } },
    { name: 'webkit', testDir: './tests/e2e', use: { ...devices['Desktop Safari'] } },
  ],
});
