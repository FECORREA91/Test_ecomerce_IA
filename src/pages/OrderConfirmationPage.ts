import type { Locator, Page } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';
import { OrderSummaryComponent } from '../components/OrderSummaryComponent';
import { step } from '../utils/step';
import { BasePage } from './BasePage';

export class OrderConfirmationPage extends BasePage {
  protected readonly path = '/order-confirmation.html';

  readonly header: HeaderComponent;
  readonly heading: Locator;
  readonly message: Locator;
  readonly orderNumberValue: Locator;
  readonly emailValue: Locator;
  readonly items: Locator;
  private readonly viewOrderLink: Locator;
  readonly continueShoppingLink: Locator;
  /** Subtotal, shipping, tax and total values. */
  readonly summary: OrderSummaryComponent;

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);
    this.heading = page.getByRole('heading', { name: 'Thank You for Your Order!' });
    this.message = page.getByText('Your order has been placed successfully.');
    // CSS: bare <strong> / <div> elements filled by script, without role or label; the ids are the stable hook.
    this.orderNumberValue = page.locator('#orderNumber');
    this.emailValue = page.locator('#orderEmail');
    this.items = page.locator('#orderItems');
    this.viewOrderLink = page.getByRole('link', { name: 'View Order' });
    this.continueShoppingLink = page.getByRole('link', { name: 'Continue Shopping' });
    this.summary = new OrderSummaryComponent(page, 'order');
  }

  /** Order number such as "ORD1797971304571". */
  async orderNumber(): Promise<string> {
    return this.orderNumberValue.innerText();
  }

  @step('View the order in My Account')
  async viewOrder(): Promise<void> {
    await this.viewOrderLink.click();
  }
}
