import type { Locator, Page } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';
import { OrderSummaryComponent } from '../components/OrderSummaryComponent';
import { handleDialogDuring } from '../utils/dialog';
import { parsePrice } from '../utils/price';
import { step } from '../utils/step';
import { BasePage } from './BasePage';

export class CartPage extends BasePage {
  protected readonly path = '/cart.html';

  readonly header: HeaderComponent;
  readonly heading: Locator;
  readonly lines: Locator;
  readonly emptyCartHeading: Locator;
  readonly continueShoppingLink: Locator;
  private readonly checkoutButton: Locator;
  /** "Order Summary" block (`div.cart-summary`): used for component screenshots. */
  readonly summaryBlock: Locator;
  /** Subtotal, shipping, tax and total values. */
  readonly summary: OrderSummaryComponent;

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);
    this.heading = page.getByRole('heading', { name: 'Shopping Cart', level: 1 });
    // CSS: the cart is built from plain divs (no table, no roles, no accessible names) and the
    // trash button is icon-only, so the classes are the only stable hook (here and in the helpers below).
    this.lines = page.locator('.cart-item');
    this.emptyCartHeading = page.getByRole('heading', { name: 'Your cart is empty' });
    this.continueShoppingLink = page.getByRole('link', { name: 'Continue Shopping' });
    this.checkoutButton = page.getByRole('button', { name: 'Proceed to Checkout' });
    this.summaryBlock = page.locator('.cart-summary');
    this.summary = new OrderSummaryComponent(page, 'cart');
  }

  /** Cart row for a product name (may match several rows if the same product has different size/color). */
  line(name: string): Locator {
    return this.lines.filter({ hasText: name });
  }

  quantityInput(name: string): Locator {
    return this.line(name).getByRole('spinbutton');
  }

  removeButton(name: string): Locator {
    return this.line(name).locator('.cart-item-remove');
  }

  async lineCount(): Promise<number> {
    return this.lines.count();
  }

  async quantity(name: string): Promise<number> {
    return Number(await this.quantityInput(name).inputValue());
  }

  /** Text such as "Size: M | Color: Green". */
  async options(name: string): Promise<string> {
    return this.line(name).locator('.cart-item-options').innerText();
  }

  async unitPrice(name: string): Promise<number> {
    return parsePrice(await this.line(name).locator('.cart-col-price').innerText());
  }

  async lineSubtotal(name: string): Promise<number> {
    return parsePrice(await this.line(name).locator('.cart-col-subtotal').innerText());
  }

  @step('Increase the quantity of "{0}"')
  async increaseQuantity(name: string): Promise<void> {
    await this.line(name).getByRole('button', { name: '+', exact: true }).click();
  }

  @step('Decrease the quantity of "{0}"')
  async decreaseQuantity(name: string): Promise<void> {
    await this.line(name).getByRole('button', { name: '-', exact: true }).click();
  }

  /** Types the quantity; the app applies it on the input's `change` event (blur). */
  @step('Set the quantity of "{0}" to {1}')
  async setQuantity(name: string, quantity: number): Promise<void> {
    const input = this.quantityInput(name);
    await input.fill(String(quantity));
    await input.blur();
  }

  /**
   * Clicks the trash button and answers the confirm "Remove this item from your cart?".
   * Returns the dialog text. With `confirm: false` the dialog is dismissed and the line stays.
   */
  @step('Remove "{0}" from the cart')
  async removeItem(name: string, { confirm = true }: { confirm?: boolean } = {}): Promise<string> {
    return handleDialogDuring(this.page, () => this.removeButton(name).click(), {
      accept: confirm,
      description: `removing "${name}" from the cart`,
    });
  }

  @step('Proceed to checkout')
  async proceedToCheckout(): Promise<void> {
    await this.checkoutButton.click();
  }
}
