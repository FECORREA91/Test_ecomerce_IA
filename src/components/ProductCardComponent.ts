import type { Locator } from '@playwright/test';
import { parsePrice } from '../utils/price';
import { step } from '../utils/step';

/**
 * Product tiles shared by the home ("Hot Sellers"), category and product
 * ("Related Products") pages. Scope it with the `root` of the grid.
 *
 * The cards are `div.product-card` with an `onclick` and no role, so they cannot
 * be found with getByRole: the class is the only stable hook. Name and price
 * inside the card are read with role/class locators.
 *
 * The catalog repeats some products (e.g. "Lucia Cross-Fit Bra"), so `card(name)`
 * can match several cards; use `first()` or `filter` on the returned locator.
 */
export class ProductCardComponent {
  readonly cards: Locator;

  constructor(private readonly root: Locator) {
    this.cards = root.locator('.product-card');
  }

  card(name: string): Locator {
    return this.cards.filter({ has: this.root.page().getByRole('heading', { name, exact: true }) });
  }

  /** Price of the first card with that name. */
  async price(name: string): Promise<number> {
    return parsePrice(await this.card(name).first().locator('.product-price').innerText());
  }

  async names(): Promise<string[]> {
    return this.cards.getByRole('heading').allInnerTexts();
  }

  async prices(): Promise<number[]> {
    const texts = await this.cards.locator('.product-price').allInnerTexts();
    return texts.map(parsePrice);
  }

  @step('Open product "{0}" from the list')
  async open(name: string): Promise<void> {
    await this.card(name).first().click();
  }
}
