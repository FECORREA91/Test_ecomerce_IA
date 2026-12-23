import { mergeTests } from '@playwright/test';
import { AccountPage } from '@pages/AccountPage';
import { CartPage } from '@pages/CartPage';
import { CategoryPage } from '@pages/CategoryPage';
import { CheckoutPage } from '@pages/CheckoutPage';
import { HomePage } from '@pages/HomePage';
import { OrderConfirmationPage } from '@pages/OrderConfirmationPage';
import { ProductPage } from '@pages/ProductPage';
import { test as dataLayerTest } from './dataLayer';
import { test as seedTest } from './seed';
import { test as storageTest } from './storage';
import { test as thirdPartyTest } from './thirdParty';
import { test as userTest } from './user';
import { test as knownDefectTest } from '../utils/knownDefect';

/**
 * Only wiring lives here: each data fixture is in its own file and the page objects are
 * instantiated below. `api.ts` stays apart on purpose: API specs import `@fixtures/api` so they
 * do not start a browser context (the third-party blocker is an auto fixture that needs one).
 *
 * To add a page: create it in `src/pages/`, add its type to the interface and
 * register the fixture in `extend` (or run the `/qa-page` command).
 */
interface PageFixtures {
  homePage: HomePage;
  /** Women's category by default; use `gotoCategory('men' | 'equipment')` for the others. */
  categoryPage: CategoryPage;
  productPage: ProductPage;
  cartPage: CartPage;
  checkoutPage: CheckoutPage;
  orderConfirmationPage: OrderConfirmationPage;
  accountPage: AccountPage;
}

const dataTest = mergeTests(thirdPartyTest, seedTest, dataLayerTest, storageTest, userTest, knownDefectTest);

export const test = dataTest.extend<PageFixtures>({
  homePage: async ({ page }, use) => {
    await use(new HomePage(page));
  },
  categoryPage: async ({ page }, use) => {
    await use(new CategoryPage(page));
  },
  productPage: async ({ page }, use) => {
    await use(new ProductPage(page));
  },
  cartPage: async ({ page }, use) => {
    await use(new CartPage(page));
  },
  checkoutPage: async ({ page }, use) => {
    await use(new CheckoutPage(page));
  },
  orderConfirmationPage: async ({ page }, use) => {
    await use(new OrderConfirmationPage(page));
  },
  accountPage: async ({ page }, use) => {
    await use(new AccountPage(page));
  },
});

export { expect } from '@playwright/test';
export type { Seed } from './seed';
