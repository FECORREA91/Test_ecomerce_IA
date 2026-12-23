import { test, expect } from '@fixtures';
import type { Category } from '@pages/CategoryPage';
import type { NavItem } from '@components/HeaderComponent';
import { allureMeta, Severity } from '@utils/allure';
import { markKnownDefect } from '@utils/knownDefect';

interface NavCase {
  readonly item: Exclude<NavItem, 'Sale'>;
  readonly target: Category;
  /** Documents links that lead to the same page as another one (an annotation, not a failure). */
  readonly note: string;
}

const navCases: readonly NavCase[] = [
  { item: "What's New", target: 'women', note: `"What's New" and "Women" lead to the same page` },
  { item: 'Women', target: 'women', note: 'Same page as "What\'s New"' },
  { item: 'Men', target: 'men', note: 'Unique destination' },
  { item: 'Gear', target: 'equipment', note: 'Same page as "Training"' },
  { item: 'Training', target: 'equipment', note: '"Training" and "Gear" lead to the same page' },
];

const categories: readonly Category[] = ['women', 'men', 'equipment'];
const SEARCH_TERM = 'capri';

test.describe('Catalog', { tag: ['@catalog'] }, () => {
  test.beforeEach(async () => {
    await allureMeta({ epic: 'Luma Storefront', feature: 'Catalog', owner: 'qa-team' });
  });

  for (const { item, target, note } of navCases) {
    test(
      `LUMA-08 "${item}" leads to the ${target} category`,
      { tag: ['@regression'] },
      async ({ homePage }) => {
        await allureMeta({ story: 'Navigation', severity: Severity.NORMAL, tms: 'LUMA-08' });
        test.info().annotations.push({ type: 'note', description: note });
        await homePage.goto();

        await homePage.header.navigateTo(item);

        await expect.poll(() => homePage.url).toMatch(new RegExp(`/category-${target}\\.html$`));
      },
    );
  }

  for (const category of categories) {
    test(
      `LUMA-09 the ${category} category lists products and a card opens its product page`,
      { tag: ['@regression'] },
      async ({ categoryPage, productPage }) => {
        await allureMeta({ story: 'Category listing', severity: Severity.NORMAL, tms: 'LUMA-09' });
        await categoryPage.gotoCategory(category);
        await expect(categoryPage.products.cards.first()).toBeVisible();
        const names = await categoryPage.products.names();
        const prices = await categoryPage.products.prices();
        expect(names.length).toBeGreaterThan(0);
        expect(prices.length).toBeGreaterThan(0);
        const [name] = names;
        const [price] = prices;
        if (name === undefined || price === undefined)
          throw new Error('The listing returned no name or price');

        await categoryPage.openProduct(name);

        await expect(productPage.name).toHaveText(name);
        await expect.poll(() => productPage.unitPrice()).toBe(price);
      },
    );
  }

  test(
    'LUMA-10 searching a term shows only matching products',
    { tag: ['@regression', '@known-defect'] },
    async ({ homePage, categoryPage }, testInfo) => {
      await allureMeta({ story: 'Search', severity: Severity.NORMAL, tms: 'LUMA-10' });
      markKnownDefect(testInfo, {
        id: 'LUMA-10',
        summary: 'la búsqueda siempre redirige a category-women.html sin filtrar por el término',
        errorPattern: /Expected substring: "capri"/,
      });
      await homePage.goto();

      await homePage.header.search(SEARCH_TERM);

      await expect(categoryPage.products.cards.first()).toBeVisible();
      const names = await categoryPage.products.names();
      expect(names.length).toBeGreaterThan(0);
      for (const name of names) {
        expect(name.toLowerCase()).toContain(SEARCH_TERM);
      }
    },
  );

  test(
    'LUMA-10 searching records a search event with the term',
    { tag: ['@regression', '@analytics'] },
    async ({ homePage, dataLayer }) => {
      await allureMeta({ story: 'Search', severity: Severity.NORMAL, tms: 'LUMA-10' });
      await dataLayer.recordAcrossPages();
      await homePage.goto();

      await homePage.header.search(SEARCH_TERM);

      await expect.poll(async () => (await dataLayer.recordedEventsOf('search')).length).toBe(1);
      const [event] = await dataLayer.recordedEventsOf('search');
      expect(event?.search).toMatchObject({ term: SEARCH_TERM });
    },
  );

  test(
    'LUMA-31 Hot Sellers cards can be reached and opened with the keyboard',
    { tag: ['@regression', '@a11y', '@known-defect'] },
    async ({ homePage }, testInfo) => {
      await allureMeta({ story: 'Keyboard access', severity: Severity.NORMAL, tms: 'LUMA-31' });
      markKnownDefect(testInfo, {
        id: 'LUMA-31',
        summary: 'las tarjetas son div con onclick, sin role ni tabindex: el teclado no las alcanza',
        errorPattern: /Expected: true\s+Received: false/,
      });
      await homePage.goto();
      await expect(homePage.hotSellers.cards.first()).toBeVisible();
      await expect(homePage.hotSellers.cards).toHaveCount(8);

      const reachedCard = await homePage.openHotSellerWithKeyboard();

      expect(reachedCard).toBe(true);
      await expect.poll(() => homePage.url).toContain('/product.html');
    },
  );

  test(
    'LUMA-31 product sizes are exposed as radios',
    { tag: ['@regression', '@a11y', '@known-defect'] },
    async ({ productPage }, testInfo) => {
      await allureMeta({ story: 'Keyboard access', severity: Severity.NORMAL, tms: 'LUMA-31' });
      markKnownDefect(testInfo, {
        id: 'LUMA-31',
        summary: 'las tallas son div clicables, no radios',
        errorPattern: /getByRole\('radio'\)[\s\S]*Expected: 5\s+Received: 0/,
      });
      await productPage.gotoProduct('LLWP11.1-28');
      await expect(productPage.name).toBeVisible();
      await expect(productPage.sizeOption('M')).toBeVisible();

      await expect(productPage.sizeRadios).toHaveCount(5);
    },
  );
});
