import { test, expect } from '@fixtures';
import { expectedTotals } from '@data/pricing';
import { products } from '@data/products';
import { CartLine, LastDialog, OrderSummary } from '@questions';
import { AddToCart, ChooseSize, Navigate, RemoveFromCart, Seed } from '@tasks';
import { CartUI, HeaderUI } from '@ui';
import { allureMeta, Severity } from '@utils/allure';

const sylvia = products.sylviaCapri;
const portia = products.portiaCapri;
const cartSummary = OrderSummary.of('cart');

test.describe('Cart', { tag: ['@cart'] }, () => {
  test.beforeEach(async () => {
    await allureMeta({ epic: 'Luma Storefront', feature: 'Cart', owner: 'qa-team' });
  });

  test('LUMA-02 totals add 10% tax and standard shipping', { tag: ['@smoke'] }, async ({ shopper }) => {
    await allureMeta({ story: 'Cart totals', severity: Severity.CRITICAL, tms: 'LUMA-02' });
    const expected = expectedTotals([{ product: sylvia }, { product: portia }]);
    await shopper.attemptsTo(Seed.cart([{ product: sylvia }, { product: portia }]));

    await shopper.attemptsTo(Navigate.toCart());

    await expect(shopper.sees(CartUI.lines)).toHaveCount(2);
    await expect.poll(() => shopper.asks(cartSummary.subtotal())).toBe(expected.subtotal);
    await expect.poll(() => shopper.asks(cartSummary.tax())).toBe(expected.tax);
    await expect.poll(() => shopper.asks(cartSummary.shipping())).toBe(expected.shipping);
    await expect.poll(() => shopper.asks(cartSummary.total())).toBe(expected.total);
  });

  test(
    'LUMA-12 same variant added twice merges into one line',
    { tag: ['@regression'] },
    async ({ shopper }) => {
      await allureMeta({ story: 'Cart lines', severity: Severity.CRITICAL, tms: 'LUMA-12' });
      await shopper.attemptsTo(
        Navigate.toProduct(sylvia.sku),
        ChooseSize.of('M'),
        AddToCart.withTheCurrentSelection(),
        AddToCart.withTheCurrentSelection(),
      );
      await expect(shopper.sees(HeaderUI.cartCount)).toHaveText('2');

      await shopper.attemptsTo(Navigate.toCart());

      await expect(shopper.sees(CartUI.lines)).toHaveCount(1);
      await expect.poll(() => shopper.asks(CartLine.of(sylvia.name).quantity())).toBe(2);
    },
  );

  test(
    'LUMA-13 different sizes of a product create separate lines',
    { tag: ['@regression'] },
    async ({ shopper }) => {
      await allureMeta({ story: 'Cart lines', severity: Severity.NORMAL, tms: 'LUMA-13' });
      const expected = expectedTotals([{ product: sylvia, quantity: 2 }]);
      await shopper.attemptsTo(
        Navigate.toProduct(sylvia.sku),
        AddToCart.with({ size: 'S' }),
        AddToCart.with({ size: 'L' }),
      );

      await shopper.attemptsTo(Navigate.toCart());

      await expect(shopper.sees(CartUI.lines)).toHaveCount(2);
      await expect(shopper.sees(CartUI.lineWith(sylvia.name, 'Size: S'))).toHaveCount(1);
      await expect(shopper.sees(CartUI.lineWith(sylvia.name, 'Size: L'))).toHaveCount(1);
      await expect.poll(() => shopper.asks(cartSummary.subtotal())).toBe(expected.subtotal);
    },
  );

  test(
    'LUMA-14 removing a line recalculates totals and the badge',
    { tag: ['@regression'] },
    async ({ shopper }) => {
      await allureMeta({ story: 'Remove from cart', severity: Severity.CRITICAL, tms: 'LUMA-14' });
      const expected = expectedTotals([{ product: portia }]);
      await shopper.attemptsTo(Seed.cart([{ product: sylvia }, { product: portia }]), Navigate.toCart());
      await expect(shopper.sees(HeaderUI.cartCount)).toHaveText('2');

      await shopper.attemptsTo(RemoveFromCart.theProduct(sylvia.name));

      expect(await shopper.asks(LastDialog.message())).toBe('Remove this item from your cart?');
      await expect(shopper.sees(CartUI.lines)).toHaveCount(1);
      await expect(shopper.sees(CartUI.line(portia.name))).toBeVisible();
      await expect(shopper.sees(HeaderUI.cartCount)).toHaveText('1');
      await expect.poll(() => shopper.asks(cartSummary.subtotal())).toBe(expected.subtotal);
      await expect.poll(() => shopper.asks(cartSummary.tax())).toBe(expected.tax);
      await expect.poll(() => shopper.asks(cartSummary.shipping())).toBe(expected.shipping);
      await expect.poll(() => shopper.asks(cartSummary.total())).toBe(expected.total);

      await shopper.attemptsTo(RemoveFromCart.theProduct(portia.name));

      await expect(shopper.sees(CartUI.emptyCartHeading)).toBeVisible();
      await expect(shopper.sees(HeaderUI.cartCount)).toHaveText('0');
    },
  );
});
