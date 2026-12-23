import * as fs from 'node:fs';
import { test, expect } from '@fixtures';
import { products } from '@data/products';
import { Navigate, Seed } from '@tasks';
import { CartUI, HomeUI } from '@ui';
import { allureMeta, Severity } from '@utils/allure';

/**
 * Component screenshots (hero and cart summary), not full pages.
 *
 * Only chromium runs @visual: firefox and webkit would write unreviewed baselines.
 * Baselines depend on OS and browser (`*-chromium-win32.png`, `*-chromium-linux.png`).
 * Only the chromium/win32 ones are generated on this machine:
 *   BASE_URL=https://luma.enablementadobe.com npx playwright test tests/e2e/visual --project=chromium --update-snapshots
 * The Linux baselines (the ones CI compares against) must be generated with the
 * official container (Playwright 1.63.0), from the repo root, and committed after reviewing the images:
 *   docker run --rm -v "$PWD:/work" -w /work -e BASE_URL=https://luma.enablementadobe.com \
 *     mcr.microsoft.com/playwright:v1.63.0-noble \
 *     sh -c "npm ci && npx playwright test tests/e2e/visual --project=chromium --update-snapshots"
 *
 * CI strategy: on Linux in CI a test with no committed baseline is skipped (with a
 * visible `warning` annotation) instead of failing (Playwright would write a new
 * baseline and fail the run). Once the Linux baselines are committed the skip stops
 * applying and the comparison is enforced.
 */
const DIFF_THRESHOLD = 0.01;
const BASELINE_COMMAND =
  'docker run --rm -v "$PWD:/work" -w /work -e BASE_URL=https://luma.enablementadobe.com mcr.microsoft.com/playwright:v1.63.0-noble ' +
  'sh -c "npm ci && npx playwright test tests/e2e/visual --project=chromium --update-snapshots"';

function skipWithoutLinuxBaseline(snapshotPath: string): void {
  const missing = !!process.env.CI && process.platform === 'linux' && !fs.existsSync(snapshotPath);
  if (missing) {
    test.info().annotations.push({
      type: 'warning',
      description: `Sin baseline Linux: genera con \`${BASELINE_COMMAND}\``,
    });
  }
  // eslint-disable-next-line playwright/no-skipped-test -- conditional: Linux CI without a committed baseline
  test.skip(
    missing,
    'No Linux baseline committed yet: generate it with the Playwright container (see the header of this file).',
  );
}

// The order summary is `position: sticky`: with a short viewport the element screenshot scrolls it and comes out blank.
test.use({ viewport: { width: 1280, height: 1000 } });

test.describe('Luma visual regression', { tag: ['@regression', '@visual'] }, () => {
  test.beforeEach(async ({ browserName }) => {
    // eslint-disable-next-line playwright/no-skipped-test -- baselines exist for chromium only
    test.skip(
      browserName !== 'chromium',
      '@visual runs on chromium only: other engines would write unreviewed baselines.',
    );
    await allureMeta({ epic: 'Luma Storefront', feature: 'Visual regression' });
  });

  test('home hero matches the baseline', async ({ shopper }, testInfo) => {
    await allureMeta({ story: 'Home hero', severity: Severity.NORMAL });
    skipWithoutLinuxBaseline(testInfo.snapshotPath('home-hero.png'));
    await shopper.attemptsTo(Navigate.toHome());
    await expect(shopper.sees(HomeUI.heroHeading)).toBeVisible();
    await expect(shopper.sees(HomeUI.heroShopLink)).toBeVisible();

    // The hero is static text on a CSS background: nothing to mask.
    await expect(shopper.sees(HomeUI.hero)).toHaveScreenshot('home-hero.png', {
      animations: 'disabled',
      caret: 'hide',
      maxDiffPixelRatio: DIFF_THRESHOLD,
    });
  });

  test('seeded cart order summary matches the baseline', async ({ shopper }, testInfo) => {
    await allureMeta({ story: 'Cart order summary', severity: Severity.NORMAL });
    skipWithoutLinuxBaseline(testInfo.snapshotPath('cart-summary.png'));
    await shopper.attemptsTo(
      Seed.cart([{ product: products.sylviaCapri, quantity: 2, size: 'M' }]),
      Navigate.toCart(),
    );
    await expect(shopper.sees(CartUI.lines)).toHaveCount(1);
    await expect(shopper.sees(CartUI.summaryBlock)).toContainText('Order Summary');

    // Fixed seed and fixed catalog price: the totals are deterministic, nothing to mask.
    await expect(shopper.sees(CartUI.summaryBlock)).toHaveScreenshot('cart-summary.png', {
      animations: 'disabled',
      caret: 'hide',
      maxDiffPixelRatio: DIFF_THRESHOLD,
    });
  });
});
