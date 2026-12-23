import { test, expect } from '@fixtures';
import { products } from '@data/products';
import { AnalyticsEvents, RecordedAnalyticsEvents } from '@questions';
import {
  AddToCart,
  Navigate,
  RecordAnalytics,
  Register,
  RemoveFromCart,
  Seed,
  SignIn,
  SignOut,
  SubscribeToNewsletter,
} from '@tasks';
import { allureMeta, Severity } from '@utils/allure';

const product = products.sylviaCapri;

/** The identity events pass the whole flow through reloads, so none may leak the credential. */
function leaksPassword(events: readonly unknown[], password: string): boolean {
  const serialized = JSON.stringify(events);
  return (
    serialized.includes(password) || serialized.includes(Buffer.from(password, 'utf8').toString('base64'))
  );
}

test.describe('Analytics', { tag: ['@analytics'] }, () => {
  test.beforeEach(async () => {
    await allureMeta({ epic: 'Luma Storefront', feature: 'Analytics', owner: 'qa-team' });
  });

  test(
    'LUMA-22 the home page sends a pageView of type home',
    { tag: ['@regression'] },
    async ({ shopper }) => {
      await allureMeta({ story: 'Page tracking', severity: Severity.NORMAL, tms: 'LUMA-22' });

      await shopper.attemptsTo(Navigate.toHome());

      await expect.poll(async () => (await shopper.asks(AnalyticsEvents.named('pageView'))).length).toBe(1);
      const [event] = await shopper.asks(AnalyticsEvents.named('pageView'));
      expect(event?.pageType).toBe('home');
    },
  );

  test(
    'LUMA-22 the product page sends a productView of type product',
    { tag: ['@regression'] },
    async ({ shopper }) => {
      await allureMeta({ story: 'Page tracking', severity: Severity.NORMAL, tms: 'LUMA-22' });

      await shopper.attemptsTo(Navigate.toProduct(product.sku));

      // The plan expected a `pageView`; the product page sends `productView` instead (see report).
      await expect
        .poll(async () => (await shopper.asks(AnalyticsEvents.named('productView'))).length)
        .toBe(1);
      const [event] = await shopper.asks(AnalyticsEvents.named('productView'));
      expect(event?.pageType).toBe('product');
    },
  );

  test(
    'LUMA-23 viewing and adding a product sends productView and addToCart with its data',
    { tag: ['@regression'] },
    async ({ shopper }) => {
      await allureMeta({ story: 'Ecommerce events', severity: Severity.NORMAL, tms: 'LUMA-23' });
      await shopper.attemptsTo(Navigate.toProduct(product.sku));
      await expect
        .poll(async () => (await shopper.asks(AnalyticsEvents.named('productView'))).length)
        .toBe(1);

      await shopper.attemptsTo(AddToCart.with({ size: 'M' }));

      await expect.poll(async () => (await shopper.asks(AnalyticsEvents.named('addToCart'))).length).toBe(1);
      const [view] = await shopper.asks(AnalyticsEvents.named('productView'));
      const [add] = await shopper.asks(AnalyticsEvents.named('addToCart'));
      expect(view?.ecommerce).toMatchObject({
        detail: { products: [{ id: product.sku, name: product.name, price: product.price }] },
      });
      expect(add?.ecommerce).toMatchObject({
        add: {
          products: [
            {
              id: product.sku,
              name: product.name,
              price: product.price,
              quantity: 1,
              size: 'M',
              color: product.color,
            },
          ],
        },
      });
    },
  );

  test(
    'LUMA-23 viewing and emptying the cart sends cartView and removeFromCart',
    { tag: ['@regression'] },
    async ({ shopper }) => {
      await allureMeta({ story: 'Ecommerce events', severity: Severity.NORMAL, tms: 'LUMA-23' });
      await shopper.attemptsTo(
        Seed.cart([{ product, size: 'M' }]),
        RecordAnalytics.acrossPages(),
        Navigate.toCart(),
      );
      await expect
        .poll(async () => (await shopper.asks(RecordedAnalyticsEvents.named('cartView'))).length)
        .toBe(1);

      await shopper.attemptsTo(RemoveFromCart.theProduct(product.name));

      await expect
        .poll(async () => (await shopper.asks(RecordedAnalyticsEvents.named('removeFromCart'))).length)
        .toBe(1);
      const [remove] = await shopper.asks(RecordedAnalyticsEvents.named('removeFromCart'));
      expect(remove?.ecommerce).toMatchObject({ remove: { products: [{ id: product.sku, quantity: 1 }] } });
    },
  );

  test.describe('identity events', () => {
    test(
      'LUMA-25 registering sends one userRegistration without the password',
      { tag: ['@regression', '@auth'] },
      async ({ shopper, user }) => {
        await allureMeta({ story: 'Identity events', severity: Severity.NORMAL, tms: 'LUMA-25' });
        await shopper.attemptsTo(RecordAnalytics.acrossPages(), Navigate.toHome());

        await shopper.attemptsTo(Register.withAccount(user));

        await expect
          .poll(async () => (await shopper.asks(RecordedAnalyticsEvents.named('userRegistration'))).length)
          .toBe(1);
        // Registration reloads the page and then sends userLogin: wait for it before judging the leak.
        await expect
          .poll(async () => (await shopper.asks(RecordedAnalyticsEvents.named('userLogin'))).length)
          .toBe(1);
        const [event] = await shopper.asks(RecordedAnalyticsEvents.named('userRegistration'));
        expect(event?.user).toMatchObject({ email: user.email, newUser: true });
        const everything = [
          ...(await shopper.asks(RecordedAnalyticsEvents.named('userRegistration'))),
          ...(await shopper.asks(RecordedAnalyticsEvents.named('userLogin'))),
        ];
        expect(leaksPassword(everything, user.password)).toBe(false);
      },
    );

    test(
      'LUMA-25 signing in sends one userLogin without the password',
      { tag: ['@regression', '@auth'] },
      async ({ shopper, user }) => {
        await allureMeta({ story: 'Identity events', severity: Severity.NORMAL, tms: 'LUMA-25' });
        await shopper.attemptsTo(Seed.user(user), RecordAnalytics.acrossPages(), Navigate.toHome());

        await shopper.attemptsTo(SignIn.withCredentials(user.email, user.password));

        await expect
          .poll(async () => (await shopper.asks(RecordedAnalyticsEvents.named('userLogin'))).length)
          .toBe(1);
        const [event] = await shopper.asks(RecordedAnalyticsEvents.named('userLogin'));
        expect(event?.user).toMatchObject({ email: user.email, loggedIn: true });
        expect(leaksPassword([event], user.password)).toBe(false);
      },
    );

    test(
      'LUMA-25 signing out sends one userLogout',
      { tag: ['@regression', '@auth'] },
      async ({ shopper, user }) => {
        await allureMeta({ story: 'Identity events', severity: Severity.NORMAL, tms: 'LUMA-25' });
        await shopper.attemptsTo(Seed.session(user), RecordAnalytics.acrossPages(), Navigate.toHome());

        await shopper.attemptsTo(SignOut.confirming());

        await expect
          .poll(async () => (await shopper.asks(RecordedAnalyticsEvents.named('userLogout'))).length)
          .toBe(1);
        const [event] = await shopper.asks(RecordedAnalyticsEvents.named('userLogout'));
        expect(event?.user).toMatchObject({ loggedIn: false });
        expect(leaksPassword([event], user.password)).toBe(false);
      },
    );
  });

  test(
    'LUMA-25 subscribing to the newsletter sends newsletterSignup',
    { tag: ['@regression', '@home'] },
    async ({ shopper, user }) => {
      await allureMeta({ story: 'Identity events', severity: Severity.NORMAL, tms: 'LUMA-25' });
      await shopper.attemptsTo(Navigate.toHome());

      await shopper.attemptsTo(SubscribeToNewsletter.withEmail(user.email));

      await expect
        .poll(async () => (await shopper.asks(AnalyticsEvents.named('newsletterSignup'))).length)
        .toBe(1);
      const [event] = await shopper.asks(AnalyticsEvents.named('newsletterSignup'));
      expect(event?.newsletter).toMatchObject({ email: user.email });
    },
  );
});
