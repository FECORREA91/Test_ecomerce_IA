import { test, expect } from '@fixtures';
import { products } from '@data/products';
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
    async ({ homePage, dataLayer }) => {
      await allureMeta({ story: 'Page tracking', severity: Severity.NORMAL, tms: 'LUMA-22' });

      await homePage.goto();

      await expect.poll(async () => (await dataLayer.eventsOf('pageView')).length).toBe(1);
      const [event] = await dataLayer.eventsOf('pageView');
      expect(event?.pageType).toBe('home');
    },
  );

  test(
    'LUMA-22 the product page sends a productView of type product',
    { tag: ['@regression'] },
    async ({ productPage, dataLayer }) => {
      await allureMeta({ story: 'Page tracking', severity: Severity.NORMAL, tms: 'LUMA-22' });

      await productPage.gotoProduct(product.sku);

      // The plan expected a `pageView`; the product page sends `productView` instead (see report).
      await expect.poll(async () => (await dataLayer.eventsOf('productView')).length).toBe(1);
      const [event] = await dataLayer.eventsOf('productView');
      expect(event?.pageType).toBe('product');
    },
  );

  test(
    'LUMA-23 viewing and adding a product sends productView and addToCart with its data',
    { tag: ['@regression'] },
    async ({ productPage, dataLayer }) => {
      await allureMeta({ story: 'Ecommerce events', severity: Severity.NORMAL, tms: 'LUMA-23' });
      await productPage.gotoProduct(product.sku);
      await expect.poll(async () => (await dataLayer.eventsOf('productView')).length).toBe(1);

      await productPage.addToCartWith({ size: 'M' });

      await expect.poll(async () => (await dataLayer.eventsOf('addToCart')).length).toBe(1);
      const [view] = await dataLayer.eventsOf('productView');
      const [add] = await dataLayer.eventsOf('addToCart');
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
    async ({ cartPage, seed, dataLayer }) => {
      await allureMeta({ story: 'Ecommerce events', severity: Severity.NORMAL, tms: 'LUMA-23' });
      await seed.cart([{ product, size: 'M' }]);
      await dataLayer.recordAcrossPages();
      await cartPage.goto();
      await expect.poll(async () => (await dataLayer.recordedEventsOf('cartView')).length).toBe(1);

      await cartPage.removeItem(product.name);

      await expect.poll(async () => (await dataLayer.recordedEventsOf('removeFromCart')).length).toBe(1);
      const [remove] = await dataLayer.recordedEventsOf('removeFromCart');
      expect(remove?.ecommerce).toMatchObject({ remove: { products: [{ id: product.sku, quantity: 1 }] } });
    },
  );

  test.describe('identity events', () => {
    test(
      'LUMA-25 registering sends one userRegistration without the password',
      { tag: ['@regression', '@auth'] },
      async ({ homePage, user, dataLayer }) => {
        await allureMeta({ story: 'Identity events', severity: Severity.NORMAL, tms: 'LUMA-25' });
        await dataLayer.recordAcrossPages();
        await homePage.goto();

        await homePage.header.register(user);

        await expect.poll(async () => (await dataLayer.recordedEventsOf('userRegistration')).length).toBe(1);
        // Registration reloads the page and then sends userLogin: wait for it before judging the leak.
        await expect.poll(async () => (await dataLayer.recordedEventsOf('userLogin')).length).toBe(1);
        const [event] = await dataLayer.recordedEventsOf('userRegistration');
        expect(event?.user).toMatchObject({ email: user.email, newUser: true });
        const everything = [
          ...(await dataLayer.recordedEventsOf('userRegistration')),
          ...(await dataLayer.recordedEventsOf('userLogin')),
        ];
        expect(leaksPassword(everything, user.password)).toBe(false);
      },
    );

    test(
      'LUMA-25 signing in sends one userLogin without the password',
      { tag: ['@regression', '@auth'] },
      async ({ homePage, seed, user, dataLayer }) => {
        await allureMeta({ story: 'Identity events', severity: Severity.NORMAL, tms: 'LUMA-25' });
        await seed.user(user);
        await dataLayer.recordAcrossPages();
        await homePage.goto();

        await homePage.header.signIn(user.email, user.password);

        await expect.poll(async () => (await dataLayer.recordedEventsOf('userLogin')).length).toBe(1);
        const [event] = await dataLayer.recordedEventsOf('userLogin');
        expect(event?.user).toMatchObject({ email: user.email, loggedIn: true });
        expect(leaksPassword([event], user.password)).toBe(false);
      },
    );

    test(
      'LUMA-25 signing out sends one userLogout',
      { tag: ['@regression', '@auth'] },
      async ({ homePage, seed, user, dataLayer }) => {
        await allureMeta({ story: 'Identity events', severity: Severity.NORMAL, tms: 'LUMA-25' });
        await seed.session(user);
        await dataLayer.recordAcrossPages();
        await homePage.goto();

        await homePage.header.signOut();

        await expect.poll(async () => (await dataLayer.recordedEventsOf('userLogout')).length).toBe(1);
        const [event] = await dataLayer.recordedEventsOf('userLogout');
        expect(event?.user).toMatchObject({ loggedIn: false });
        expect(leaksPassword([event], user.password)).toBe(false);
      },
    );
  });

  test(
    'LUMA-25 subscribing to the newsletter sends newsletterSignup',
    { tag: ['@regression', '@home'] },
    async ({ homePage, user, dataLayer }) => {
      await allureMeta({ story: 'Identity events', severity: Severity.NORMAL, tms: 'LUMA-25' });
      await homePage.goto();

      await homePage.subscribeToNewsletter(user.email);

      await expect.poll(async () => (await dataLayer.eventsOf('newsletterSignup')).length).toBe(1);
      const [event] = await dataLayer.eventsOf('newsletterSignup');
      expect(event?.newsletter).toMatchObject({ email: user.email });
    },
  );
});
