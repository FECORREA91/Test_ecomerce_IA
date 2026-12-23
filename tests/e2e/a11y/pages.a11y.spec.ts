import { test, expect } from '@fixtures';
import { products } from '@data/products';
import { AccessibilityViolations } from '@questions';
import type { Actor } from '@screenplay';
import { Navigate, Seed } from '@tasks';
import { CartUI, CategoryUI, CheckoutUI, HomeUI, ProductUI } from '@ui';
import { allureMeta, Severity } from '@utils/allure';
import { diffBaseline } from '@utils/a11y';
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

interface AuditedPage {
  readonly name: string;
  /** Opens the page and waits for its "ready" locator. */
  readonly open: (shopper: Actor) => Promise<void>;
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
    open: async (shopper) => {
      await shopper.attemptsTo(Navigate.toHome());
      await expect(shopper.sees(HomeUI.heroHeading)).toBeVisible();
      await expect(shopper.sees(HomeUI.hotSellersHeading)).toBeVisible();
    },
    baseline: { 'color-contrast': 9, 'link-name': 4 },
  },
  {
    name: 'women category',
    open: async (shopper) => {
      await shopper.attemptsTo(Navigate.toCategory('women'));
      await expect(shopper.sees(CategoryUI.heading)).toBeVisible();
      await expect(shopper.sees(CategoryUI.products.cards).first()).toBeVisible();
    },
    baseline: { 'color-contrast': 39, 'link-in-text-block': 1, 'link-name': 4, 'select-name': 1 },
  },
  {
    name: 'product page',
    open: async (shopper) => {
      await shopper.attemptsTo(Navigate.toProduct(products.sylviaCapri.sku));
      await expect(shopper.sees(ProductUI.name)).toHaveText(products.sylviaCapri.name);
    },
    baseline: { 'color-contrast': 6, label: 1, 'link-in-text-block': 2, 'link-name': 4 },
  },
  {
    name: 'cart',
    open: async (shopper) => {
      await shopper.attemptsTo(
        Seed.cart([{ product: products.sylviaCapri, quantity: 1, size: 'M' }]),
        Navigate.toCart(),
      );
      await expect(shopper.sees(CartUI.lines)).toHaveCount(1);
    },
    baseline: { 'button-name': 1, 'color-contrast': 1, label: 1, 'link-in-text-block': 1, 'link-name': 4 },
  },
  {
    name: 'checkout',
    open: async (shopper) => {
      await shopper.attemptsTo(
        Seed.cart([{ product: products.sylviaCapri, quantity: 1, size: 'M' }]),
        Navigate.toCheckout(),
      );
      await expect(shopper.sees(CheckoutUI.heading)).toBeVisible();
      await expect(shopper.sees(CheckoutUI.firstNameInput)).toBeVisible();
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
        async ({ shopper }) => {
          await allureMeta({ story: `WCAG regressions: ${audited.name}`, severity: Severity.CRITICAL });
          for (const ruleId of Object.keys(audited.baseline)) {
            test.info().annotations.push({
              type: 'issue',
              description: `PENDIENTE: a11y ${ruleId} en ${audited.name}`,
            });
          }
          await audited.open(shopper);

          const actual = await shopper.asks(
            AccessibilityViolations.seriousAndCritical(`axe-${audited.name}`),
          );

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
