import { productCardsIn } from './ProductCardsUI';
import { Target } from './Target';

export type Size = 'XS' | 'S' | 'M' | 'L' | 'XL';
export type ProductTab = 'Details' | 'Reviews';

const byId = (description: string, id: string): Target =>
  Target.the(description).locatedBy((page) => page.locator(id));

const relatedProductsHeading = Target.the('the Related Products heading').locatedBy((page) =>
  page.getByRole('heading', { name: 'Related Products' }),
);

export const ProductUI = {
  name: Target.the('the product name').locatedBy((page) => page.getByRole('heading', { level: 1 })),
  // CSS (#id): price, description, SKU, category, breadcrumb link (dynamic text) and the tab panels
  // are bare spans/divs with no role or label; the ids are the stable hook.
  price: byId('the product price', '#productPrice'),
  description: byId('the product description', '#productDescription'),
  sku: byId('the product SKU', '#productSku'),
  category: byId('the product category', '#productCategory'),
  breadcrumbCategoryLink: byId('the breadcrumb category link', '#breadcrumbCategory'),
  /** Size choices exposed as radios; today they are plain divs, so this is empty (known defect). */
  sizeRadios: Target.the('the size radios').locatedBy((page) => page.getByRole('radio')),
  /** Size choices are clickable divs without role (known accessibility defect), found by text inside `.size-options`. */
  sizeOption: (size: Size): Target =>
    Target.the(`the size ${size} option`).locatedBy((page) =>
      page.locator('.size-options').getByText(size, { exact: true }),
    ),
  // CSS: size options are plain divs; `.selected` is the only signal of the choice.
  selectedSize: Target.the('the selected size').locatedBy((page) => page.locator('.size-option.selected')),
  /** Color swatches are empty divs whose only name is their `title` attribute. */
  colorOption: (color: string): Target =>
    Target.the(`the ${color} color swatch`).locatedBy((page) => page.getByTitle(color, { exact: true })),
  quantityInput: Target.the('the quantity field').locatedBy((page) => page.getByRole('spinbutton')),
  increaseQuantityButton: Target.the('the + quantity button').locatedBy((page) =>
    page.getByRole('button', { name: '+', exact: true }),
  ),
  decreaseQuantityButton: Target.the('the - quantity button').locatedBy((page) =>
    page.getByRole('button', { name: '-', exact: true }),
  ),
  addToCartButton: Target.the('the Add to Cart button').locatedBy((page) =>
    page.getByRole('button', { name: 'Add to Cart' }),
  ),
  tab: (tab: ProductTab): Target =>
    Target.the(`the ${tab} tab`).locatedBy((page) => page.getByRole('button', { name: tab })),
  detailsPanel: byId('the Details panel', '#details'),
  reviewsPanel: byId('the Reviews panel', '#reviews'),
  relatedProducts: productCardsIn(
    'Related Products',
    Target.the('the Related Products section').locatedBy((page) =>
      page.locator('section', { has: relatedProductsHeading.locate(page) }),
    ),
  ),
};
