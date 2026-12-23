import { test, expect } from '@fixtures';
import { buildOrder } from '@data/factories/order.factory';
import { buildPaymentInfo, buildShippingInfo } from '@data/factories/user.factory';
import { expectedTotals, SHIPPING } from '@data/pricing';
import type { ShippingMethod } from '@data/pricing';
import { products } from '@data/products';
import { allureMeta, Severity } from '@utils/allure';

const product = products.sylviaCapri;

test.describe('Checkout', { tag: ['@checkout'] }, () => {
  test.beforeEach(async () => {
    await allureMeta({ epic: 'Luma Storefront', feature: 'Checkout', owner: 'qa-team' });
  });

  test(
    'LUMA-03 guest completes checkout and reaches the order confirmation',
    { tag: ['@smoke'] },
    async ({ seed, cartPage, checkoutPage, orderConfirmationPage }) => {
      await allureMeta({ story: 'Place order', severity: Severity.BLOCKER, tms: 'LUMA-03' });
      const expected = expectedTotals([{ product }]);
      await seed.cart([{ product }]);

      await cartPage.goto();
      await cartPage.proceedToCheckout();
      await expect(checkoutPage.heading).toBeVisible();
      await checkoutPage.completeCheckout(buildShippingInfo(), buildPaymentInfo());

      await expect(orderConfirmationPage.heading).toBeVisible();
      await expect(orderConfirmationPage.message).toBeVisible();
      await expect.poll(() => orderConfirmationPage.orderNumber()).toMatch(/^ORD\d+$/);
      await expect(orderConfirmationPage.items).toContainText(product.name);
      await expect.poll(() => orderConfirmationPage.summary.subtotal()).toBe(expected.subtotal);
      await expect.poll(() => orderConfirmationPage.summary.tax()).toBe(expected.tax);
      await expect.poll(() => orderConfirmationPage.summary.shipping()).toBe(expected.shipping);
      await expect.poll(() => orderConfirmationPage.summary.total()).toBe(expected.total);
      await expect(orderConfirmationPage.header.cartCount).toHaveText('0');
    },
  );

  for (const method of ['express', 'overnight'] as const satisfies readonly ShippingMethod[]) {
    test(
      `LUMA-15 ${method} shipping recalculates the checkout total`,
      { tag: ['@regression'] },
      async ({ seed, checkoutPage }) => {
        await allureMeta({ story: 'Shipping methods', severity: Severity.CRITICAL, tms: 'LUMA-15' });
        const expected = expectedTotals([{ product }], method);
        await seed.cart([{ product }]);
        await checkoutPage.goto();

        await checkoutPage.chooseShippingMethod(method);

        await expect.poll(() => checkoutPage.summary.shipping()).toBe(SHIPPING[method]);
        await expect.poll(() => checkoutPage.summary.tax()).toBe(expected.tax);
        await expect.poll(() => checkoutPage.summary.total()).toBe(expected.total);
      },
    );
  }

  test(
    'LUMA-21 seeded order is listed in My Orders with its total',
    { tag: ['@regression'] },
    async ({ user, seed, accountPage }) => {
      await allureMeta({ story: 'Order history', severity: Severity.CRITICAL, tms: 'LUMA-21' });
      const order = buildOrder({ lines: [{ product }] });
      await seed.order(user, order);
      await seed.session(user);

      await accountPage.goto();
      await accountPage.openSection('My Orders');

      await expect(accountPage.orderCard(order.orderId)).toBeVisible();
      await expect.poll(() => accountPage.orderTotal(order.orderId)).toBe(order.total);
      await expect.poll(() => accountPage.orderStatus(order.orderId)).toBe(order.status);
    },
  );

  test(
    'LUMA-21 order placed through checkout appears in My Orders',
    { tag: ['@regression'] },
    async ({ user, seed, cartPage, checkoutPage, orderConfirmationPage, accountPage }) => {
      await allureMeta({ story: 'Order history', severity: Severity.CRITICAL, tms: 'LUMA-21' });
      const expected = expectedTotals([{ product }]);
      await seed.user(user);
      await seed.session(user);
      await seed.cart([{ product }]);
      await cartPage.goto();
      await cartPage.proceedToCheckout();
      await checkoutPage.completeCheckout(buildShippingInfo(), buildPaymentInfo());
      await expect(orderConfirmationPage.orderNumberValue).toHaveText(/^ORD\d+$/);
      const orderNumber = await orderConfirmationPage.orderNumber();

      await accountPage.goto();
      await accountPage.openSection('My Orders');

      await expect(accountPage.orderCard(orderNumber)).toBeVisible();
      await expect.poll(() => accountPage.orderTotal(orderNumber)).toBe(expected.total);
    },
  );

  test(
    'LUMA-24 purchase event carries the order id, revenue and lines',
    { tag: ['@regression', '@analytics'] },
    async ({ seed, cartPage, checkoutPage, orderConfirmationPage, dataLayer }) => {
      await allureMeta({ story: 'Purchase tracking', severity: Severity.CRITICAL, tms: 'LUMA-24' });
      const expected = expectedTotals([{ product }]);
      await seed.cart([{ product }]);
      await cartPage.goto();
      await cartPage.proceedToCheckout();
      await checkoutPage.completeCheckout(buildShippingInfo(), buildPaymentInfo());
      await expect(orderConfirmationPage.orderNumberValue).toHaveText(/^ORD\d+$/);
      const orderNumber = await orderConfirmationPage.orderNumber();

      await expect.poll(async () => (await dataLayer.eventsOf('purchase')).length).toBe(1);

      const [purchase] = await dataLayer.eventsOf('purchase');
      expect(purchase).toMatchObject({
        ecommerce: {
          currencyCode: 'USD',
          purchase: {
            actionField: { id: orderNumber, revenue: expected.total, shipping: expected.shipping },
            products: [{ id: product.sku, name: product.name, price: product.price, quantity: 1 }],
          },
        },
      });
    },
  );
});
