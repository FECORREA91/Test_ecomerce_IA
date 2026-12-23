import { test, expect } from '@fixtures';
import { buildOrder } from '@data/factories/order.factory';
import { buildPaymentInfo, buildShippingInfo } from '@data/factories/user.factory';
import { expectedTotals, SHIPPING } from '@data/pricing';
import type { ShippingMethod } from '@data/pricing';
import { products } from '@data/products';
import { AnalyticsEvents, MyOrders, OrderConfirmation, OrderSummary } from '@questions';
import { Checkout, ChooseShipping, Navigate, OpenAccountSection, ProceedToCheckout, Seed } from '@tasks';
import { AccountUI, CheckoutUI, HeaderUI, OrderConfirmationUI } from '@ui';
import { allureMeta, Severity } from '@utils/allure';

const product = products.sylviaCapri;
const ORDER_NUMBER = /^ORD\d+$/;

test.describe('Checkout', { tag: ['@checkout'] }, () => {
  test.beforeEach(async () => {
    await allureMeta({ epic: 'Luma Storefront', feature: 'Checkout', owner: 'qa-team' });
  });

  test(
    'LUMA-03 guest completes checkout and reaches the order confirmation',
    { tag: ['@smoke'] },
    async ({ shopper }) => {
      await allureMeta({ story: 'Place order', severity: Severity.BLOCKER, tms: 'LUMA-03' });
      const expected = expectedTotals([{ product }]);
      const orderSummary = OrderSummary.of('order');
      await shopper.attemptsTo(Seed.cart([{ product }]), Navigate.toCart(), ProceedToCheckout());
      await expect(shopper.sees(CheckoutUI.heading)).toBeVisible();

      await shopper.attemptsTo(Checkout.completeWith(buildShippingInfo(), buildPaymentInfo()));

      await expect(shopper.sees(OrderConfirmationUI.heading)).toBeVisible();
      await expect(shopper.sees(OrderConfirmationUI.message)).toBeVisible();
      await expect.poll(() => shopper.asks(OrderConfirmation.number())).toMatch(ORDER_NUMBER);
      await expect(shopper.sees(OrderConfirmationUI.items)).toContainText(product.name);
      await expect.poll(() => shopper.asks(orderSummary.subtotal())).toBe(expected.subtotal);
      await expect.poll(() => shopper.asks(orderSummary.tax())).toBe(expected.tax);
      await expect.poll(() => shopper.asks(orderSummary.shipping())).toBe(expected.shipping);
      await expect.poll(() => shopper.asks(orderSummary.total())).toBe(expected.total);
      await expect(shopper.sees(HeaderUI.cartCount)).toHaveText('0');
    },
  );

  for (const method of ['express', 'overnight'] as const satisfies readonly ShippingMethod[]) {
    test(
      `LUMA-15 ${method} shipping recalculates the checkout total`,
      { tag: ['@regression'] },
      async ({ shopper }) => {
        await allureMeta({ story: 'Shipping methods', severity: Severity.CRITICAL, tms: 'LUMA-15' });
        const expected = expectedTotals([{ product }], method);
        const checkoutSummary = OrderSummary.of('checkout');
        await shopper.attemptsTo(Seed.cart([{ product }]), Navigate.toCheckout());

        await shopper.attemptsTo(ChooseShipping.method(method));

        await expect.poll(() => shopper.asks(checkoutSummary.shipping())).toBe(SHIPPING[method]);
        await expect.poll(() => shopper.asks(checkoutSummary.tax())).toBe(expected.tax);
        await expect.poll(() => shopper.asks(checkoutSummary.total())).toBe(expected.total);
      },
    );
  }

  test(
    'LUMA-21 seeded order is listed in My Orders with its total',
    { tag: ['@regression'] },
    async ({ shopper, user }) => {
      await allureMeta({ story: 'Order history', severity: Severity.CRITICAL, tms: 'LUMA-21' });
      const order = buildOrder({ lines: [{ product }] });
      await shopper.attemptsTo(Seed.order(user, order), Seed.session(user));

      await shopper.attemptsTo(Navigate.toAccount(), OpenAccountSection.named('My Orders'));

      await expect(shopper.sees(AccountUI.orderCard(order.orderId))).toBeVisible();
      await expect.poll(() => shopper.asks(MyOrders.totalOf(order.orderId))).toBe(order.total);
      await expect.poll(() => shopper.asks(MyOrders.statusOf(order.orderId))).toBe(order.status);
    },
  );

  test(
    'LUMA-21 order placed through checkout appears in My Orders',
    { tag: ['@regression'] },
    async ({ shopper, user }) => {
      await allureMeta({ story: 'Order history', severity: Severity.CRITICAL, tms: 'LUMA-21' });
      const expected = expectedTotals([{ product }]);
      await shopper.attemptsTo(
        Seed.user(user),
        Seed.session(user),
        Seed.cart([{ product }]),
        Navigate.toCart(),
        ProceedToCheckout(),
        Checkout.completeWith(buildShippingInfo(), buildPaymentInfo()),
      );
      await expect(shopper.sees(OrderConfirmationUI.orderNumber)).toHaveText(ORDER_NUMBER);
      const orderNumber = await shopper.asks(OrderConfirmation.number());

      await shopper.attemptsTo(Navigate.toAccount(), OpenAccountSection.named('My Orders'));

      await expect(shopper.sees(AccountUI.orderCard(orderNumber))).toBeVisible();
      await expect.poll(() => shopper.asks(MyOrders.totalOf(orderNumber))).toBe(expected.total);
    },
  );

  test(
    'LUMA-24 purchase event carries the order id, revenue and lines',
    { tag: ['@regression', '@analytics'] },
    async ({ shopper }) => {
      await allureMeta({ story: 'Purchase tracking', severity: Severity.CRITICAL, tms: 'LUMA-24' });
      const expected = expectedTotals([{ product }]);
      await shopper.attemptsTo(
        Seed.cart([{ product }]),
        Navigate.toCart(),
        ProceedToCheckout(),
        Checkout.completeWith(buildShippingInfo(), buildPaymentInfo()),
      );
      await expect(shopper.sees(OrderConfirmationUI.orderNumber)).toHaveText(ORDER_NUMBER);
      const orderNumber = await shopper.asks(OrderConfirmation.number());

      await expect.poll(async () => (await shopper.asks(AnalyticsEvents.named('purchase'))).length).toBe(1);

      const [purchase] = await shopper.asks(AnalyticsEvents.named('purchase'));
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
