import type { Locator, Page } from '@playwright/test';
import { HeaderComponent } from '../components/HeaderComponent';
import { OrderSummaryComponent } from '../components/OrderSummaryComponent';
import type { PaymentInfo, ShippingInfo } from '../data/customer';
import type { ShippingMethod } from '../data/pricing';
import { step } from '../utils/step';
import { BasePage } from './BasePage';

const SHIPPING_METHOD_NAME: Record<ShippingMethod, string> = {
  standard: 'Standard Shipping',
  express: 'Express Shipping',
  overnight: 'Overnight Shipping',
};

/**
 * Three-step checkout on one page: Shipping -> Payment -> Review. Guest checkout
 * is allowed and the shipping form comes prefilled with demo values.
 */
export class CheckoutPage extends BasePage {
  protected readonly path = '/checkout.html';

  readonly header: HeaderComponent;
  readonly heading: Locator;
  /** Subtotal, shipping, tax and total values of the sidebar. */
  readonly summary: OrderSummaryComponent;

  readonly firstNameInput: Locator;
  readonly lastNameInput: Locator;
  readonly emailInput: Locator;
  private readonly addressInput: Locator;
  private readonly cityInput: Locator;
  private readonly stateSelect: Locator;
  private readonly zipInput: Locator;
  private readonly phoneInput: Locator;
  private readonly continueToPaymentButton: Locator;

  private readonly cardNumberInput: Locator;
  private readonly cardholderNameInput: Locator;
  private readonly expiryInput: Locator;
  private readonly cvvInput: Locator;
  readonly billingSameAsShippingCheckbox: Locator;
  private readonly continueToReviewButton: Locator;
  readonly backToShippingButton: Locator;

  readonly reviewShippingAddress: Locator;
  readonly reviewPayment: Locator;
  readonly reviewItems: Locator;
  readonly editShippingButton: Locator;
  readonly editPaymentButton: Locator;
  readonly backToPaymentButton: Locator;
  private readonly placeOrderButton: Locator;

  constructor(page: Page) {
    super(page);
    this.header = new HeaderComponent(page);
    this.heading = page.getByRole('heading', { name: 'Checkout', level: 1 });
    this.summary = new OrderSummaryComponent(page, 'checkout');

    // CSS (#id): the <label>s have no `for`, so getByLabel finds nothing and these inputs expose
    // no accessible name or placeholder. Same for the review blocks, plain divs filled by script.
    this.firstNameInput = page.locator('#shipFirstName');
    this.lastNameInput = page.locator('#shipLastName');
    this.emailInput = page.locator('#shipEmail');
    this.addressInput = page.locator('#shipAddress');
    this.cityInput = page.locator('#shipCity');
    this.stateSelect = page.getByRole('combobox');
    this.zipInput = page.locator('#shipZip');
    this.phoneInput = page.locator('#shipPhone');
    this.continueToPaymentButton = page.getByRole('button', { name: 'Continue to Payment' });

    this.cardNumberInput = page.getByPlaceholder('1234 5678 9012 3456', { exact: true });
    this.cardholderNameInput = page.locator('#cardName'); // no label, no placeholder
    this.expiryInput = page.getByPlaceholder('MM/YY', { exact: true });
    this.cvvInput = page.getByPlaceholder('123', { exact: true });
    this.billingSameAsShippingCheckbox = page.getByRole('checkbox', {
      name: /Billing address same as shipping/,
    });
    this.continueToReviewButton = page.getByRole('button', { name: 'Continue to Review' });
    this.backToShippingButton = this.sectionButton('.checkout-step-content', 'Payment Information', 'Back');

    this.reviewShippingAddress = page.locator('#reviewShipping');
    this.reviewPayment = page.locator('#reviewPayment');
    this.reviewItems = page.locator('#reviewItems');
    this.editShippingButton = this.sectionButton('.review-section', 'Shipping Address', 'Edit');
    this.editPaymentButton = this.sectionButton('.review-section', 'Payment Method', 'Edit');
    this.backToPaymentButton = this.sectionButton('.checkout-step-content', 'Review Your Order', 'Back');
    this.placeOrderButton = page.getByRole('button', { name: 'Place Order' });
  }

  /** Button inside the container headed `heading`: the Back and Edit buttons repeat their name across steps. */
  private sectionButton(container: string, heading: string, name: string): Locator {
    const section = this.page
      .locator(container)
      .filter({ has: this.page.getByRole('heading', { name: heading }) });
    return section.getByRole('button', { name });
  }

  shippingMethodOption(method: ShippingMethod): Locator {
    return this.page.getByRole('radio', { name: SHIPPING_METHOD_NAME[method] });
  }

  @step('Choose {0} shipping')
  async chooseShippingMethod(method: ShippingMethod): Promise<void> {
    await this.shippingMethodOption(method).check();
  }

  @step('Fill the shipping address')
  async fillShipping(info: ShippingInfo): Promise<void> {
    await this.firstNameInput.fill(info.firstName);
    await this.lastNameInput.fill(info.lastName);
    await this.emailInput.fill(info.email);
    await this.addressInput.fill(info.address);
    await this.cityInput.fill(info.city);
    await this.stateSelect.selectOption({ label: info.state });
    await this.zipInput.fill(info.zip);
    await this.phoneInput.fill(info.phone);
  }

  @step('Continue to payment')
  async continueToPayment(): Promise<void> {
    await this.continueToPaymentButton.click();
  }

  @step('Fill the card details')
  async fillPayment(info: PaymentInfo): Promise<void> {
    await this.cardNumberInput.fill(info.cardNumber);
    await this.cardholderNameInput.fill(info.cardholderName);
    await this.expiryInput.fill(info.expiry);
    await this.cvvInput.fill(info.cvv);
  }

  @step('Continue to review')
  async continueToReview(): Promise<void> {
    await this.continueToReviewButton.click();
  }

  @step('Place the order')
  async placeOrder(): Promise<void> {
    await this.placeOrderButton.click();
  }

  /** Runs the three steps with the given data and places the order. */
  @step('Complete checkout')
  async completeCheckout(
    shipping: ShippingInfo,
    payment: PaymentInfo,
    method: ShippingMethod = 'standard',
  ): Promise<void> {
    await this.fillShipping(shipping);
    await this.chooseShippingMethod(method);
    await this.continueToPayment();
    await this.fillPayment(payment);
    await this.continueToReview();
    await this.placeOrder();
  }
}
