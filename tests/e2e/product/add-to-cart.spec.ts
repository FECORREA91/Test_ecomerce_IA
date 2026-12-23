import { test, expect } from '@fixtures';
import { expectedTotals } from '@data/pricing';
import { products } from '@data/products';
import { CartLine, LastDialog, ProductDetails } from '@questions';
import { AddToCart, ChangeProductQuantity, Navigate, OpenProduct } from '@tasks';
import { CartUI, HeaderUI, ProductUI } from '@ui';
import { allureMeta, Severity } from '@utils/allure';

const product = products.sylviaCapri;

test.describe('Product', { tag: ['@product'] }, () => {
  test.beforeEach(async () => {
    await allureMeta({ epic: 'Luma Storefront', feature: 'Product', owner: 'qa-team' });
  });

  test(
    'LUMA-01 visitor opens a product from the home and adds it to the cart',
    { tag: ['@smoke', '@cart'] },
    async ({ shopper }) => {
      await allureMeta({ story: 'Add to cart', severity: Severity.BLOCKER, tms: 'LUMA-01' });

      await shopper.attemptsTo(Navigate.toHome(), OpenProduct.fromHotSellers(product.name));

      await expect(shopper.sees(ProductUI.name)).toHaveText(product.name);
      await expect(shopper.sees(ProductUI.sku)).toHaveText(product.sku);
      await expect.poll(() => shopper.asks(ProductDetails.unitPrice())).toBe(product.price);
      await expect(shopper.sees(HeaderUI.cartCount)).toHaveText('0');

      await shopper.attemptsTo(AddToCart.with({ size: 'M', color: product.color }));

      expect(await shopper.asks(LastDialog.message())).toContain(product.name);
      await expect(shopper.sees(HeaderUI.cartCount)).toHaveText('1');

      await shopper.attemptsTo(Navigate.toCartFromTheHeader());

      await expect(shopper.sees(CartUI.lines)).toHaveCount(1);
      await expect(shopper.sees(CartUI.line(product.name))).toBeVisible();
      await expect.poll(() => shopper.asks(CartLine.of(product.name).quantity())).toBe(1);
      await expect.poll(() => shopper.asks(CartLine.of(product.name).options())).toContain('Size: M');
    },
  );

  test(
    'LUMA-11 quantity chosen with plus and minus reaches the cart',
    { tag: ['@regression', '@cart'] },
    async ({ shopper }) => {
      await allureMeta({ story: 'Quantity', severity: Severity.NORMAL, tms: 'LUMA-11' });
      const expected = expectedTotals([{ product, quantity: 2 }]);
      await shopper.attemptsTo(Navigate.toProduct(product.sku));

      await shopper.attemptsTo(ChangeProductQuantity.up(), ChangeProductQuantity.up());
      await expect(shopper.sees(ProductUI.quantityInput)).toHaveValue('3');
      await shopper.attemptsTo(ChangeProductQuantity.down());
      await expect(shopper.sees(ProductUI.quantityInput)).toHaveValue('2');
      await shopper.attemptsTo(AddToCart.with({ size: 'M' }));

      await shopper.attemptsTo(Navigate.toCart());

      await expect.poll(() => shopper.asks(CartLine.of(product.name).quantity())).toBe(2);
      await expect.poll(() => shopper.asks(CartLine.of(product.name).subtotal())).toBe(expected.subtotal);
    },
  );

  test(
    'LUMA-16 adding without a size is rejected and leaves the cart empty',
    { tag: ['@regression'] },
    async ({ shopper }) => {
      await allureMeta({ story: 'Variant validation', severity: Severity.NORMAL, tms: 'LUMA-16' });
      await shopper.attemptsTo(Navigate.toProduct(product.sku));

      await shopper.attemptsTo(AddToCart.withTheCurrentSelection());

      expect(await shopper.asks(LastDialog.message())).toBe('Please select a size');
      await expect(shopper.sees(HeaderUI.cartCount)).toHaveText('0');

      await shopper.attemptsTo(Navigate.toCart());

      await expect(shopper.sees(CartUI.emptyCartHeading)).toBeVisible();
      await expect(shopper.sees(CartUI.lines)).toHaveCount(0);
    },
  );
});
