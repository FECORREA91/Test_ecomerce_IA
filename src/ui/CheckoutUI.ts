import type { ShippingMethod } from '../data/pricing';
import { Target } from './Target';

const SHIPPING_METHOD_NAME: Record<ShippingMethod, string> = {
  standard: 'Standard Shipping',
  express: 'Express Shipping',
  overnight: 'Overnight Shipping',
};

// CSS (#id): the <label>s have no `for`, so getByLabel finds nothing and these inputs expose
// no accessible name or placeholder. Same for the review blocks, plain divs filled by script.
const byId = (description: string, id: string): Target =>
  Target.the(description).locatedBy((page) => page.locator(id));

const byPlaceholder = (description: string, placeholder: string): Target =>
  Target.the(description).locatedBy((page) => page.getByPlaceholder(placeholder, { exact: true }));

/** Button inside the container headed `heading`: the Back and Edit buttons repeat their name across steps. */
const sectionButton = (description: string, container: string, heading: string, name: string): Target =>
  Target.the(description).locatedBy((page) =>
    page
      .locator(container)
      .filter({ has: page.getByRole('heading', { name: heading }) })
      .getByRole('button', { name }),
  );

const button = (name: string): Target =>
  Target.the(`the ${name} button`).locatedBy((page) => page.getByRole('button', { name }));

/** Three-step checkout on one page: Shipping -> Payment -> Review. */
export const CheckoutUI = {
  heading: Target.the('the Checkout heading').locatedBy((page) =>
    page.getByRole('heading', { name: 'Checkout', level: 1 }),
  ),

  firstNameInput: byId('the shipping first name field', '#shipFirstName'),
  lastNameInput: byId('the shipping last name field', '#shipLastName'),
  emailInput: byId('the shipping email field', '#shipEmail'),
  addressInput: byId('the shipping address field', '#shipAddress'),
  cityInput: byId('the shipping city field', '#shipCity'),
  stateSelect: Target.the('the shipping state select').locatedBy((page) => page.getByRole('combobox')),
  zipInput: byId('the shipping zip field', '#shipZip'),
  phoneInput: byId('the shipping phone field', '#shipPhone'),
  shippingMethodOption: (method: ShippingMethod): Target =>
    Target.the(`the ${method} shipping option`).locatedBy((page) =>
      page.getByRole('radio', { name: SHIPPING_METHOD_NAME[method] }),
    ),
  continueToPaymentButton: button('Continue to Payment'),

  cardNumberInput: byPlaceholder('the card number field', '1234 5678 9012 3456'),
  cardholderNameInput: byId('the cardholder name field', '#cardName'), // no label, no placeholder
  expiryInput: byPlaceholder('the card expiry field', 'MM/YY'),
  cvvInput: byPlaceholder('the CVV field', '123'),
  billingSameAsShippingCheckbox: Target.the('the "billing same as shipping" checkbox').locatedBy((page) =>
    page.getByRole('checkbox', { name: /Billing address same as shipping/ }),
  ),
  continueToReviewButton: button('Continue to Review'),
  backToShippingButton: sectionButton(
    'the Back button of the payment step',
    '.checkout-step-content',
    'Payment Information',
    'Back',
  ),

  reviewShippingAddress: byId('the reviewed shipping address', '#reviewShipping'),
  reviewPayment: byId('the reviewed payment', '#reviewPayment'),
  reviewItems: byId('the reviewed items', '#reviewItems'),
  editShippingButton: sectionButton(
    'the Edit button of the shipping address',
    '.review-section',
    'Shipping Address',
    'Edit',
  ),
  editPaymentButton: sectionButton(
    'the Edit button of the payment method',
    '.review-section',
    'Payment Method',
    'Edit',
  ),
  backToPaymentButton: sectionButton(
    'the Back button of the review step',
    '.checkout-step-content',
    'Review Your Order',
    'Back',
  ),
  placeOrderButton: button('Place Order'),
};
