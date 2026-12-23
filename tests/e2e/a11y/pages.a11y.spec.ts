import { test, expect } from '@fixtures';
import type { CartPage } from '@pages/CartPage';
import type { CategoryPage } from '@pages/CategoryPage';
import type { CheckoutPage } from '@pages/CheckoutPage';
import type { HomePage } from '@pages/HomePage';
import type { ProductPage } from '@pages/ProductPage';
import type { Seed } from '@fixtures';
import { products } from '@data/products';
import { allureMeta, Severity } from '@utils/allure';
import { diffBaseline, scanA11y, seriousOnly, toBaseline } from '@utils/a11y';
import type { ViolationBaseline } from '@utils/a11y';

/*
 * Scope: only `serious` and `critical` impacts are asserted. `moderate` and `minor`
 * are left out on purpose: they are mostly best-practice noise on the Luma demo store,
 * and asserting them would keep the suite red without a prioritised backlog. They stay
 * out of the baseline; widen the scope once serious/critical reach zero.
 * axe does not cover keyboard, focus order or screen readers: test those separately.
 *
 * Engine: runs on chromium only (skipped elsewhere), like the visual specs. The axe verdict does
 * not depend on the browser, and the exact node baseline is generated on chromium. On firefox
 * and webkit axe is 3-6x slower (35-58 s on firefox) and exceeds the 30 s test timeout.
 */

interface Fixtures {
  homePage: HomePage;
  categoryPage: CategoryPage;
  productPage: ProductPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  seed: Seed;
}

interface AuditedPage {
  readonly name: string;
  /** Opens the page and waits for its "ready" locator. */
  readonly open: (f: Fixtures) => Promise<void>;
  /**
   * Exact baseline of serious/critical axe violations: `{ ruleId: uniqueNodeCount }`.
   * The test fails on a new rule, more nodes, fewer nodes or a rule that disappeared:
   * when a defect is fixed, lower the baseline here.
   */
  readonly baseline: ViolationBaseline;
}

// Baselines come from the 2026-12-22 audit (all are product defects).
const auditedPages: readonly AuditedPage[] = [
  {
    name: 'home',
    open: async ({ homePage }) => {
      await homePage.goto();
      await expect(homePage.heroHeading).toBeVisible();
      await expect(homePage.hotSellersHeading).toBeVisible();
    },
    baseline: { 'color-contrast': 9, 'link-name': 4 },
  },
  {
    name: 'women category',
    open: async ({ categoryPage }) => {
      await categoryPage.goto();
      await expect(categoryPage.heading).toBeVisible();
      await expect(categoryPage.products.cards.first()).toBeVisible();
    },
    baseline: { 'color-contrast': 39, 'link-in-text-block': 1, 'link-name': 4, 'select-name': 1 },
  },
  {
    name: 'product page',
    open: async ({ productPage }) => {
      await productPage.gotoProduct(products.sylviaCapri.sku);
      await expect(productPage.name).toHaveText(products.sylviaCapri.name);
    },
    baseline: { 'color-contrast': 6, label: 1, 'link-in-text-block': 2, 'link-name': 4 },
  },
  {
    name: 'cart',
    open: async ({ cartPage, seed }) => {
      await seed.cart([{ product: products.sylviaCapri, quantity: 1, size: 'M' }]);
      await cartPage.goto();
      await expect(cartPage.lines).toHaveCount(1);
    },
    baseline: { 'button-name': 1, 'color-contrast': 1, label: 1, 'link-in-text-block': 1, 'link-name': 4 },
  },
  {
    name: 'checkout',
    open: async ({ checkoutPage, seed }) => {
      await seed.cart([{ product: products.sylviaCapri, quantity: 1, size: 'M' }]);
      await checkoutPage.goto();
      await expect(checkoutPage.heading).toBeVisible();
      await expect(checkoutPage.firstNameInput).toBeVisible();
    },
    baseline: { 'color-contrast': 5, label: 7, 'link-in-text-block': 2, 'link-name': 4, 'select-name': 1 },
  },
];

test.describe(
  'Luma accessibility (axe, WCAG 2.2 AA)',
  { tag: ['@regression', '@a11y', '@accessibility'] },
  () => {
    test.beforeEach(async ({ browserName }) => {
      test.skip(
        browserName !== 'chromium',
        'a11y runs on chromium only: axe results do not depend on the engine, the baseline is per chromium, and axe takes 3-6x longer on firefox/webkit',
      );
      await allureMeta({ epic: 'Luma Storefront', feature: 'Accessibility' });
    });

    for (const audited of auditedPages) {
      test(
        `${audited.name} serious/critical violations match the baseline`,
        { tag: ['@known-defect'] },
        async ({ homePage, categoryPage, productPage, cartPage, checkoutPage, seed, page }) => {
          const fixtures = { homePage, categoryPage, productPage, cartPage, checkoutPage, seed };
          await allureMeta({ story: `WCAG regressions: ${audited.name}`, severity: Severity.CRITICAL });
          for (const ruleId of Object.keys(audited.baseline)) {
            test.info().annotations.push({
              type: 'issue',
              description: `PENDIENTE: a11y ${ruleId} en ${audited.name}`,
            });
          }
          await audited.open(fixtures);

          const actual = toBaseline(seriousOnly(await scanA11y(page, { name: `axe-${audited.name}` })));

          const changes = diffBaseline(audited.baseline, actual);
          expect(
            changes,
            `a11y baseline changed on "${audited.name}":\n${changes.join('\n')}\nActual baseline: ${JSON.stringify(actual)}`,
          ).toEqual([]);
        },
      );
    }
  },
);
