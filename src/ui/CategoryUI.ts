import { productCardsIn } from './ProductCardsUI';
import { Target } from './Target';

export type Category = 'women' | 'men' | 'equipment';
export type SortOption = 'Position' | 'Name' | 'Price: Low to High' | 'Price: High to Low';

export const CategoryUI = {
  heading: Target.the('the category heading').locatedBy((page) => page.getByRole('heading', { level: 1 })),
  // The count is a bare span inside `div.product-count` ("38 Items").
  itemCount: Target.the('the item count').locatedBy((page) => page.locator('#productCount')),
  // "Sort By:" is not associated to the select; it is the only combobox on the page.
  sortSelect: Target.the('the Sort By select').locatedBy((page) => page.getByRole('combobox')),
  /** Filter checkbox in the sidebar (category, size, price), e.g. "Tops", "M", "Under $50". */
  filterOption: (label: string): Target =>
    Target.the(`the "${label}" filter`).locatedBy((page) =>
      page.getByRole('checkbox', { name: label, exact: true }),
    ),
  products: productCardsIn(
    'the product listing',
    Target.the('the category page').locatedBy((page) => page.locator('body')),
  ),
};
