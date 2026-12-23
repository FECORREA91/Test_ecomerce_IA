import { test, expect } from '@fixtures';
import { expectedTotals } from '@data/pricing';
import { products } from '@data/products';
import { CartLine, OrderSummary } from '@questions';
import { AddToCart, Navigate, Seed } from '@tasks';
import type { Activity } from '@screenplay';
import { CartUI } from '@ui';
import { allureMeta, Severity } from '@utils/allure';
import { markKnownDefect } from '@utils/knownDefect';

const product = products.sylviaCapri;
const quantity = 2;
const expected = expectedTotals([{ product, quantity }]);
const cartSummary = OrderSummary.of('cart');

/** Two ways to arrange the same cart: they must be indistinguishable in the UI. */
const arrangers: Record<string, readonly Activity[]> = {
  'created through the UI': [Navigate.toProduct(product.sku), AddToCart.with({ size: 'M', quantity })],
  'seeded with Seed.cart': [Seed.cart([{ product, quantity, size: 'M' }])],
};

test.describe('Seed contract', { tag: ['@cart'] }, () => {
  test.beforeEach(async () => {
    await allureMeta({ epic: 'Luma Storefront', feature: 'Test data', owner: 'qa-team' });
  });

  for (const [source, arrange] of Object.entries(arrangers)) {
    test(
      `a cart ${source} shows the reference name, quantity and totals`,
      { tag: ['@regression'] },
      async ({ shopper }) => {
        await allureMeta({ story: 'Seeded cart equals UI cart', severity: Severity.CRITICAL });
        const line = CartLine.of(product.name);
        await shopper.attemptsTo(...arrange);

        await shopper.attemptsTo(Navigate.toCart());

        await expect(shopper.sees(CartUI.lines)).toHaveCount(1);
        await expect(shopper.sees(CartUI.line(product.name))).toBeVisible();
        await expect.poll(() => shopper.asks(line.quantity())).toBe(quantity);
        await expect.poll(() => shopper.asks(line.options())).toContain(`Size: M | Color: ${product.color}`);
        await expect.poll(() => shopper.asks(line.unitPrice())).toBe(product.price);
        await expect.poll(() => shopper.asks(line.subtotal())).toBe(expected.subtotal);
        await expect.poll(() => shopper.asks(cartSummary.subtotal())).toBe(expected.subtotal);
        await expect.poll(() => shopper.asks(cartSummary.total())).toBe(expected.total);
      },
    );
  }

  // Half-cent tax. No catalog price can trigger it (all are multiples of $0.20), so the cart is
  // seeded with a made-up price. js/cart.js computes `subtotal * 0.10` in floating point and
  // prints it with toFixed(2): 0.15 * 0.1 is 0.01499... and shows $0.01, where half up
  // (`expectedTotals`) gives $0.02. The test asserts the CORRECT value and is a known defect.
  test(
    'LUMA-34 tax rounds half-up on half-cent subtotals',
    { tag: ['@regression', '@known-defect'] },
    async ({ shopper }, testInfo) => {
      await allureMeta({ story: 'Tax rounding', severity: Severity.MINOR, tms: 'LUMA-34' });
      markKnownDefect(testInfo, {
        id: 'LUMA-34',
        summary:
          'el impuesto de un subtotal de 0.15 se muestra como 0.01 (flotante + toFixed) en vez de 0.02',
        errorPattern: /Expected: 0\.02\s+Received: 0\.01/,
      });
      const halfCentProduct = { ...product, price: 0.15 };
      const expectedTax = expectedTotals([{ product: halfCentProduct }]).tax;
      await shopper.attemptsTo(Seed.cart([{ product: halfCentProduct, size: 'M' }]));

      await shopper.attemptsTo(Navigate.toCart());

      await expect(shopper.sees(CartUI.lines)).toHaveCount(1);
      await expect.poll(() => shopper.asks(cartSummary.subtotal())).toBe(0.15);
      await expect.poll(() => shopper.asks(cartSummary.tax())).toBe(expectedTax);
    },
  );
});
