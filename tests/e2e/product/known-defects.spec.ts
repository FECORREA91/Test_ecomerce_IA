import { test, expect } from '@fixtures';
import { products } from '@data/products';
import { allureMeta, Severity } from '@utils/allure';
import { markKnownDefect } from '@utils/knownDefect';

const product = products.sylviaCapri;
const NARROW_VIEWPORT = { width: 929, height: 861 };

/** Each test describes the CORRECT behavior and is expected to fail until the defect is fixed. */
test.describe('Known defects', { tag: ['@product'] }, () => {
  test.beforeEach(async () => {
    await allureMeta({ epic: 'Luma Storefront', feature: 'Product', owner: 'qa-team' });
  });

  test(
    'LUMA-26 add to cart is clickable at 929x861',
    { tag: ['@regression', '@known-defect'] },
    async ({ productPage }, testInfo) => {
      await allureMeta({ story: 'Add to cart layout', severity: Severity.CRITICAL, tms: 'LUMA-26' });
      markKnownDefect(testInfo, {
        id: 'LUMA-26',
        summary: 'la imagen sticky de la galeria intercepta el clic en "Add to Cart" por debajo de ~1000 px',
        errorPattern:
          /waiting for getByRole\('button', \{ name: 'Add to Cart' \}\)[\s\S]*intercepts pointer events/,
      });
      test.setTimeout(20_000);
      // At 929 px the gallery also covers the size options, so the size is chosen at the default
      // desktop width and the window is narrowed afterwards: the click under test is "Add to Cart".
      await productPage.gotoProduct(product.sku);
      await productPage.selectSize('M');
      await expect(productPage.selectedSize).toHaveText('M');
      await productPage.resizeWindow(NARROW_VIEWPORT.width, NARROW_VIEWPORT.height);
      await expect(productPage.addToCartButton).toBeVisible();
      await expect(productPage.addToCartButton).toBeEnabled();

      const alertText = await productPage.addToCart();

      expect(alertText).toContain(product.name);
      await expect(productPage.header.cartCount).toHaveText('1');
    },
  );

  test(
    'LUMA-27 related products do not include the product being viewed',
    { tag: ['@regression', '@known-defect'] },
    async ({ productPage }, testInfo) => {
      await allureMeta({ story: 'Related products', severity: Severity.MINOR, tms: 'LUMA-27' });
      markKnownDefect(testInfo, {
        id: 'LUMA-27',
        summary: 'Related Products incluye el producto actual',
        errorPattern: /Expected value: not "Sylvia Capri"/,
      });
      await productPage.gotoProduct(product.sku);
      await expect(productPage.name).toHaveText(product.name);
      await expect(productPage.relatedProducts.cards.first()).toBeVisible();
      const related = await productPage.relatedProducts.names();
      expect(related.length).toBeGreaterThan(0);

      expect(related).not.toContain(product.name);
    },
  );

  test(
    'LUMA-29 description spells the product name like its title',
    { tag: ['@regression', '@known-defect'] },
    async ({ productPage }, testInfo) => {
      await allureMeta({ story: 'Product copy', severity: Severity.TRIVIAL, tms: 'LUMA-29' });
      markKnownDefect(testInfo, {
        id: 'LUMA-29',
        summary: 'la descripcion dice "Silvia Capri" y el titulo "Sylvia Capri"',
        errorPattern: /Expected substring: not "Silvia"/,
      });
      await productPage.gotoProduct(product.sku);
      await expect(productPage.name).toHaveText(product.name);
      await expect(productPage.description).toContainText('Capri');

      await expect(productPage.description).not.toContainText('Silvia');
    },
  );
});
