import { test, expect } from '@fixtures';
import { expectedTotals } from '@data/pricing';
import { products } from '@data/products';
import { allureMeta, Severity } from '@utils/allure';

const sylvia = products.sylviaCapri;
const portia = products.portiaCapri;

test.describe('Cart', { tag: ['@cart'] }, () => {
  test.beforeEach(async () => {
    await allureMeta({ epic: 'Luma Storefront', feature: 'Cart', owner: 'qa-team' });
  });

  test(
    'LUMA-02 totals add 10% tax and standard shipping',
    { tag: ['@smoke'] },
    async ({ seed, cartPage }) => {
      await allureMeta({ story: 'Cart totals', severity: Severity.CRITICAL, tms: 'LUMA-02' });
      const expected = expectedTotals([{ product: sylvia }, { product: portia }]);
      await seed.cart([{ product: sylvia }, { product: portia }]);

      await cartPage.goto();

      await expect(cartPage.lines).toHaveCount(2);
      await expect.poll(() => cartPage.summary.subtotal()).toBe(expected.subtotal);
      await expect.poll(() => cartPage.summary.tax()).toBe(expected.tax);
      await expect.poll(() => cartPage.summary.shipping()).toBe(expected.shipping);
      await expect.poll(() => cartPage.summary.total()).toBe(expected.total);
    },
  );

  test(
    'LUMA-12 same variant added twice merges into one line',
    { tag: ['@regression'] },
    async ({ productPage, cartPage }) => {
      await allureMeta({ story: 'Cart lines', severity: Severity.CRITICAL, tms: 'LUMA-12' });
      await productPage.gotoProduct(sylvia.sku);
      await productPage.selectSize('M');
      await productPage.addToCart();
      await productPage.addToCart();
      await expect(productPage.header.cartCount).toHaveText('2');

      await cartPage.goto();

      await expect(cartPage.lines).toHaveCount(1);
      await expect.poll(() => cartPage.quantity(sylvia.name)).toBe(2);
    },
  );

  test(
    'LUMA-13 different sizes of a product create separate lines',
    { tag: ['@regression'] },
    async ({ productPage, cartPage }) => {
      await allureMeta({ story: 'Cart lines', severity: Severity.NORMAL, tms: 'LUMA-13' });
      const expected = expectedTotals([{ product: sylvia, quantity: 2 }]);
      await productPage.gotoProduct(sylvia.sku);
      await productPage.addToCartWith({ size: 'S' });
      await productPage.addToCartWith({ size: 'L' });

      await cartPage.goto();

      await expect(cartPage.lines).toHaveCount(2);
      await expect(cartPage.line(sylvia.name).filter({ hasText: 'Size: S' })).toHaveCount(1);
      await expect(cartPage.line(sylvia.name).filter({ hasText: 'Size: L' })).toHaveCount(1);
      await expect.poll(() => cartPage.summary.subtotal()).toBe(expected.subtotal);
    },
  );

  test(
    'LUMA-14 removing a line recalculates totals and the badge',
    { tag: ['@regression'] },
    async ({ seed, cartPage }) => {
      await allureMeta({ story: 'Remove from cart', severity: Severity.CRITICAL, tms: 'LUMA-14' });
      const expected = expectedTotals([{ product: portia }]);
      await seed.cart([{ product: sylvia }, { product: portia }]);
      await cartPage.goto();
      await expect(cartPage.header.cartCount).toHaveText('2');

      const confirmText = await cartPage.removeItem(sylvia.name);

      expect(confirmText).toBe('Remove this item from your cart?');
      await expect(cartPage.lines).toHaveCount(1);
      await expect(cartPage.line(portia.name)).toBeVisible();
      await expect(cartPage.header.cartCount).toHaveText('1');
      await expect.poll(() => cartPage.summary.subtotal()).toBe(expected.subtotal);
      await expect.poll(() => cartPage.summary.tax()).toBe(expected.tax);
      await expect.poll(() => cartPage.summary.shipping()).toBe(expected.shipping);
      await expect.poll(() => cartPage.summary.total()).toBe(expected.total);

      await cartPage.removeItem(portia.name);

      await expect(cartPage.emptyCartHeading).toBeVisible();
      await expect(cartPage.header.cartCount).toHaveText('0');
    },
  );
});
