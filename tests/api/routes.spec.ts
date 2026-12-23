import { test, expect } from '@fixtures/api';
import { allureMeta, Severity } from '@utils/allure';

interface RouteCase {
  readonly path: string;
  readonly smoke?: boolean;
}

const HTML = /^text\/html/;
const JAVASCRIPT = /^(text|application)\/(x-)?(java|ecma)script/;

const existingPages: readonly RouteCase[] = [
  { path: '/', smoke: true },
  { path: 'index.html' },
  { path: 'category-women.html' },
  { path: 'category-men.html' },
  { path: 'category-equipment.html' },
  { path: 'product.html?id=LLWP11.1-28', smoke: true },
  { path: 'cart.html' },
  { path: 'checkout.html' },
  { path: 'order-confirmation.html' },
  { path: 'account.html' },
];
const missingPages = ['confirmation.html', 'search.html', 'login.html'] as const;
const scripts = ['js/cart.js', 'js/auth.js', 'js/products.js', 'js/data-layer.js', 'js/main.js'] as const;

test.describe('Luma site routes', { tag: ['@routes', '@api'] }, () => {
  test.beforeEach(async () => {
    await allureMeta({ epic: 'Luma Storefront', feature: 'Site routes', owner: 'qa-team' });
  });

  for (const { path, smoke } of existingPages) {
    test(
      `LUMA-07 page ${path} responds 200 with HTML`,
      { tag: [smoke ? '@smoke' : '@regression'] },
      async ({ lumaSite }) => {
        await allureMeta({
          story: 'Site routes',
          severity: smoke ? Severity.CRITICAL : Severity.NORMAL,
          tms: 'LUMA-07',
        });

        const response = await lumaSite.getPage(path);

        expect(response.status).toBe(200);
        expect(response.contentType).toMatch(HTML);
      },
    );
  }

  for (const path of missingPages) {
    test(`LUMA-07 missing page ${path} responds 404`, { tag: ['@regression'] }, async ({ lumaSite }) => {
      await allureMeta({ story: 'Site routes', severity: Severity.NORMAL, tms: 'LUMA-07' });

      const response = await lumaSite.getPage(path);

      expect(response.status).toBe(404);
    });
  }

  for (const path of scripts) {
    test(
      `LUMA-07 asset ${path} responds 200 as JavaScript`,
      { tag: ['@regression'] },
      async ({ lumaSite }) => {
        await allureMeta({ story: 'Site routes', severity: Severity.NORMAL, tms: 'LUMA-07' });

        const response = await lumaSite.getPage(path);

        expect(response.status).toBe(200);
        expect(response.contentType).toMatch(JAVASCRIPT);
      },
    );
  }
});
