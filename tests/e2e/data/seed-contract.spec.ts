import { test, expect } from '@fixtures';
import type { Seed } from '@fixtures';
import { expectedTotals } from '@data/pricing';
import { products } from '@data/products';
import type { ProductPage } from '@pages/ProductPage';
import { allureMeta, Severity } from '@utils/allure';
import { markKnownDefect } from '@utils/knownDefect';

const product = products.sylviaCapri;
const quantity = 2;
const expected = expectedTotals([{ product, quantity }]);

type Arranger = (fixtures: { productPage: ProductPage; seed: Seed }) => Promise<void>;

const arrangers: Record<string, Arranger> = {
  'created through the UI': async ({ productPage }) => {
    await productPage.gotoProduct(product.sku);
    await productPage.addToCartWith({ size: 'M', quantity });
  },
  'seeded with seed.cart': async ({ seed }) => {
    await seed.cart([{ product, quantity, size: 'M' }]);
  },
};

test.describe('Seed contract', { tag: ['@cart'] }, () => {
  test.beforeEach(async () => {
    await allureMeta({ epic: 'Luma Storefront', feature: 'Test data', owner: 'qa-team' });
  });

  for (const [source, arrange] of Object.entries(arrangers)) {
    test(
      `a cart ${source} shows the reference name, quantity and totals`,
      { tag: ['@regression'] },
      async ({ productPage, seed, cartPage }) => {
        await allureMeta({ story: 'Seeded cart equals UI cart', severity: Severity.CRITICAL });
        await arrange({ productPage, seed });

        await cartPage.goto();

        await expect(cartPage.lines).toHaveCount(1);
        await expect(cartPage.line(product.name)).toBeVisible();
        await expect.poll(() => cartPage.quantity(product.name)).toBe(quantity);
        await expect
          .poll(() => cartPage.options(product.name))
          .toContain(`Size: M | Color: ${product.color}`);
        await expect.poll(() => cartPage.unitPrice(product.name)).toBe(product.price);
        await expect.poll(() => cartPage.lineSubtotal(product.name)).toBe(expected.subtotal);
        await expect.poll(() => cartPage.summary.subtotal()).toBe(expected.subtotal);
        await expect.poll(() => cartPage.summary.total()).toBe(expected.total);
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
    async ({ seed, cartPage }, testInfo) => {
      await allureMeta({ story: 'Tax rounding', severity: Severity.MINOR, tms: 'LUMA-34' });
      markKnownDefect(testInfo, {
        id: 'LUMA-34',
        summary:
          'el impuesto de un subtotal de 0.15 se muestra como 0.01 (flotante + toFixed) en vez de 0.02',
        errorPattern: /Expected: 0\.02\s+Received: 0\.01/,
      });
      const halfCentProduct = { ...product, price: 0.15 };
      const expectedTax = expectedTotals([{ product: halfCentProduct }]).tax;
      await seed.cart([{ product: halfCentProduct, size: 'M' }]);

      await cartPage.goto();

      await expect(cartPage.lines).toHaveCount(1);
      await expect.poll(() => cartPage.summary.subtotal()).toBe(0.15);
      await expect.poll(() => cartPage.summary.tax()).toBe(expectedTax);
    },
  );
});
