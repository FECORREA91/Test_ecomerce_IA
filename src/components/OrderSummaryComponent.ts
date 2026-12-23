import type { Locator, Page } from '@playwright/test';
import { parsePrice } from '../utils/price';

/** Id prefix of each page that renders the subtotal / shipping / tax / total block. */
export type OrderSummaryScope = 'cart' | 'checkout' | 'order';

/**
 * Subtotal, shipping, tax and total shown in the cart, the checkout sidebar and
 * the order confirmation. The values are bare spans (no role, no test id) whose
 * ids follow `<scope>Subtotal`, `<scope>Shipping`, `<scope>Tax`, `<scope>Total`.
 */
export class OrderSummaryComponent {
  private readonly subtotalValue: Locator;
  private readonly shippingValue: Locator;
  private readonly taxValue: Locator;
  private readonly totalValue: Locator;

  constructor(page: Page, scope: OrderSummaryScope) {
    this.subtotalValue = page.locator(`#${scope}Subtotal`);
    this.shippingValue = page.locator(`#${scope}Shipping`);
    this.taxValue = page.locator(`#${scope}Tax`);
    this.totalValue = page.locator(`#${scope}Total`);
  }

  async subtotal(): Promise<number> {
    return parsePrice(await this.subtotalValue.innerText());
  }

  async shipping(): Promise<number> {
    return parsePrice(await this.shippingValue.innerText());
  }

  async tax(): Promise<number> {
    return parsePrice(await this.taxValue.innerText());
  }

  async total(): Promise<number> {
    return parsePrice(await this.totalValue.innerText());
  }
}
