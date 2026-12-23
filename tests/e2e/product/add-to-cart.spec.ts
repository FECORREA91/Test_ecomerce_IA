import { test, expect } from '@fixtures';
import { expectedTotals } from '@data/pricing';
import { products } from '@data/products';
import { allureMeta, Severity } from '@utils/allure';

const product = products.sylviaCapri;

test.describe('Product', { tag: ['@product'] }, () => {
  test.beforeEach(async () => {
    await allureMeta({ epic: 'Luma Storefront', feature: 'Product', owner: 'qa-team' });
  });

  test(
    'LUMA-01 visitor opens a product from the home and adds it to the cart',
    { tag: ['@smoke', '@cart'] },
    async ({ homePage, productPage, cartPage }) => {
      await allureMeta({ story: 'Add to cart', severity: Severity.BLOCKER, tms: 'LUMA-01' });

      await homePage.goto();
      await homePage.openHotSeller(product.name);

      await expect(productPage.name).toHaveText(product.name);
      await expect(productPage.sku).toHaveText(product.sku);
      await expect.poll(() => productPage.unitPrice()).toBe(product.price);
      await expect(productPage.header.cartCount).toHaveText('0');

      const alertText = await productPage.addToCartWith({ size: 'M', color: product.color });

      expect(alertText).toContain(product.name);
      await expect(productPage.header.cartCount).toHaveText('1');

      await productPage.header.openCart();

      await expect(cartPage.lines).toHaveCount(1);
      await expect(cartPage.line(product.name)).toBeVisible();
      await expect.poll(() => cartPage.quantity(product.name)).toBe(1);
      await expect.poll(() => cartPage.options(product.name)).toContain('Size: M');
    },
  );

  test(
    'LUMA-11 quantity chosen with plus and minus reaches the cart',
    { tag: ['@regression', '@cart'] },
    async ({ productPage, cartPage }) => {
      await allureMeta({ story: 'Quantity', severity: Severity.NORMAL, tms: 'LUMA-11' });
      const expected = expectedTotals([{ product, quantity: 2 }]);
      await productPage.gotoProduct(product.sku);

      await productPage.increaseQuantity();
      await productPage.increaseQuantity();
      await expect(productPage.quantityInput).toHaveValue('3');
      await productPage.decreaseQuantity();
      await expect(productPage.quantityInput).toHaveValue('2');
      await productPage.addToCartWith({ size: 'M' });

      await cartPage.goto();

      await expect.poll(() => cartPage.quantity(product.name)).toBe(2);
      await expect.poll(() => cartPage.lineSubtotal(product.name)).toBe(expected.subtotal);
    },
  );

  test(
    'LUMA-16 adding without a size is rejected and leaves the cart empty',
    { tag: ['@regression'] },
    async ({ productPage, cartPage }) => {
      await allureMeta({ story: 'Variant validation', severity: Severity.NORMAL, tms: 'LUMA-16' });
      await productPage.gotoProduct(product.sku);

      const alertText = await productPage.addToCart();

      expect(alertText).toBe('Please select a size');
      await expect(productPage.header.cartCount).toHaveText('0');

      await cartPage.goto();

      await expect(cartPage.emptyCartHeading).toBeVisible();
      await expect(cartPage.lines).toHaveCount(0);
    },
  );
});
