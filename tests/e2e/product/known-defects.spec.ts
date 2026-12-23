import { test, expect } from '@fixtures';
import { products } from '@data/products';
import { Resize } from '@interactions';
import { LastDialog, ProductCards } from '@questions';
import { AddToCart, ChooseSize, Navigate } from '@tasks';
import { HeaderUI, ProductUI } from '@ui';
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
    async ({ shopper }, testInfo) => {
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
      await shopper.attemptsTo(Navigate.toProduct(product.sku), ChooseSize.of('M'));
      await expect(shopper.sees(ProductUI.selectedSize)).toHaveText('M');
      await shopper.attemptsTo(Resize.viewportTo(NARROW_VIEWPORT.width, NARROW_VIEWPORT.height));
      await expect(shopper.sees(ProductUI.addToCartButton)).toBeVisible();
      await expect(shopper.sees(ProductUI.addToCartButton)).toBeEnabled();

      await shopper.attemptsTo(AddToCart.withTheCurrentSelection());

      expect(await shopper.asks(LastDialog.message())).toContain(product.name);
      await expect(shopper.sees(HeaderUI.cartCount)).toHaveText('1');
    },
  );

  test(
    'LUMA-27 related products do not include the product being viewed',
    { tag: ['@regression', '@known-defect'] },
    async ({ shopper }, testInfo) => {
      await allureMeta({ story: 'Related products', severity: Severity.MINOR, tms: 'LUMA-27' });
      markKnownDefect(testInfo, {
        id: 'LUMA-27',
        summary: 'Related Products incluye el producto actual',
        errorPattern: /Expected value: not "Sylvia Capri"/,
      });
      await shopper.attemptsTo(Navigate.toProduct(product.sku));
      await expect(shopper.sees(ProductUI.name)).toHaveText(product.name);
      await expect(shopper.sees(ProductUI.relatedProducts.cards).first()).toBeVisible();
      const related = await shopper.asks(ProductCards.namesIn(ProductUI.relatedProducts));
      expect(related.length).toBeGreaterThan(0);

      expect(related).not.toContain(product.name);
    },
  );

  test(
    'LUMA-29 description spells the product name like its title',
    { tag: ['@regression', '@known-defect'] },
    async ({ shopper }, testInfo) => {
      await allureMeta({ story: 'Product copy', severity: Severity.TRIVIAL, tms: 'LUMA-29' });
      markKnownDefect(testInfo, {
        id: 'LUMA-29',
        summary: 'la descripcion dice "Silvia Capri" y el titulo "Sylvia Capri"',
        errorPattern: /Expected substring: not "Silvia"/,
      });
      await shopper.attemptsTo(Navigate.toProduct(product.sku));
      await expect(shopper.sees(ProductUI.name)).toHaveText(product.name);
      await expect(shopper.sees(ProductUI.description)).toContainText('Capri');

      await expect(shopper.sees(ProductUI.description)).not.toContainText('Silvia');
    },
  );
});
