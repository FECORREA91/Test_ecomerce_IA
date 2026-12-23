import { test, expect } from '@fixtures/api';
import { allureMeta, attachJson, Severity } from '@utils/allure';

const KNOWN_CATEGORIES = ['women', 'men', 'equipment'] as const;

test.describe('Luma catalog contract', { tag: ['@regression', '@catalog', '@api'] }, () => {
  test.beforeEach(async () => {
    await allureMeta({ epic: 'Luma Storefront', feature: 'Catalog contract', owner: 'qa-team' });
  });

  test('every product has a unique SKU, a name, a valid price and a known category', async ({ lumaSite }) => {
    await allureMeta({ story: 'Product data integrity', severity: Severity.CRITICAL });
    const catalog = await lumaSite.getCatalog();

    expect(catalog.length).toBeGreaterThan(0);
    const skus = catalog.map((product) => product.id);
    const duplicated = skus.filter((sku, index) => skus.indexOf(sku) !== index);
    expect(duplicated, 'duplicated SKUs').toEqual([]);

    const invalid = catalog
      .filter(
        (product) =>
          product.id.trim() === '' ||
          product.name.trim() === '' ||
          !(product.price > 0) ||
          Math.round(product.price * 100) / 100 !== product.price ||
          !(KNOWN_CATEGORIES as readonly string[]).includes(product.category),
      )
      .map(({ id, name, price, category }) => ({ id, name, price, category }));
    expect(invalid, 'products violating the contract').toEqual([]);
  });

  test('catalog contains Sylvia Capri (LLWP11.1-28) at 33.60', async ({ lumaSite }) => {
    await allureMeta({ story: 'Reference product', severity: Severity.CRITICAL });
    const catalog = await lumaSite.getCatalog();

    const product = catalog.find((item) => item.id === 'LLWP11.1-28');

    expect(product).toMatchObject({ name: 'Sylvia Capri', price: 33.6 });
  });

  test('every category lists at least one product', async ({ lumaSite }) => {
    await allureMeta({ story: 'Category coverage', severity: Severity.NORMAL });
    const catalog = await lumaSite.getCatalog();
    const perCategory = Object.fromEntries(
      KNOWN_CATEGORIES.map((category) => [
        category,
        catalog.filter((product) => product.category === category).length,
      ]),
    );
    await attachJson('catalog summary', { total: catalog.length, perCategory });

    for (const category of KNOWN_CATEGORIES) {
      expect(perCategory[category], `products in ${category}`).toBeGreaterThanOrEqual(1);
    }
  });
});
