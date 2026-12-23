import type { Locator, Page } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';
import { ProductCardComponent } from '../components/ProductCardComponent';
import { step } from '../utils/step';
import { BasePage } from './BasePage';

export type Category = 'women' | 'men' | 'equipment';
export type SortOption = 'Position' | 'Name' | 'Price: Low to High' | 'Price: High to Low';

const categoryPath = (category: Category): string => `/category-${category}.html`;

export class CategoryPage extends BasePage {
  protected readonly path: string;

  readonly header: HeaderComponent;
  readonly heading: Locator;
  private readonly itemCount: Locator;
  private readonly sortSelect: Locator;
  readonly products: ProductCardComponent;

  constructor(page: Page, category: Category = 'women') {
    super(page);
    this.path = categoryPath(category);
    this.header = new HeaderComponent(page);
    this.heading = page.getByRole('heading', { level: 1 });
    // The count is a bare span inside `div.product-count` ("38 Items").
    this.itemCount = page.locator('#productCount');
    // "Sort By:" is not associated to the select; it is the only combobox on the page.
    this.sortSelect = page.getByRole('combobox');
    this.products = new ProductCardComponent(page.locator('body'));
  }

  @step('Open the "{0}" category')
  async gotoCategory(category: Category): Promise<void> {
    await this.goto(categoryPath(category));
  }

  /** Filter checkbox in the sidebar (category, size, price), e.g. "Tops", "M", "Under $50". */
  filterOption(label: string): Locator {
    return this.page.getByRole('checkbox', { name: label, exact: true });
  }

  async totalItems(): Promise<number> {
    return Number(await this.itemCount.innerText());
  }

  @step('Filter by "{0}"')
  async applyFilter(label: string): Promise<void> {
    await this.filterOption(label).check();
  }

  @step('Remove filter "{0}"')
  async removeFilter(label: string): Promise<void> {
    await this.filterOption(label).uncheck();
  }

  @step('Sort by "{0}"')
  async sortBy(option: SortOption): Promise<void> {
    await this.sortSelect.selectOption({ label: option });
  }

  @step('Open product "{0}"')
  async openProduct(name: string): Promise<void> {
    await this.products.open(name);
  }
}
