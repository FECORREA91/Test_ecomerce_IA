import { Target } from './Target';

// CSS: the cart is built from plain divs (no table, no roles, no accessible names) and the
// trash button is icon-only, so the classes are the only stable hook.
const lines = Target.the('the cart lines').locatedBy((page) => page.locator('.cart-item'));

/** Cart row for a product name (may match several rows if the same product has different size/color). */
const line = (name: string): Target =>
  Target.the(`the cart line of "${name}"`).locatedBy((page) => lines.locate(page).filter({ hasText: name }));

const inLine = (name: string, what: string, selector: string): Target =>
  Target.the(`the ${what} of "${name}"`).locatedBy((page) => line(name).locate(page).locator(selector));

export const CartUI = {
  heading: Target.the('the Shopping Cart heading').locatedBy((page) =>
    page.getByRole('heading', { name: 'Shopping Cart', level: 1 }),
  ),
  lines,
  line,
  /** Line of a product with a given option text, e.g. `lineWith('Sylvia Capri', 'Size: S')`. */
  lineWith: (name: string, optionText: string): Target =>
    Target.the(`the cart line of "${name}" with "${optionText}"`).locatedBy((page) =>
      line(name).locate(page).filter({ hasText: optionText }),
    ),
  quantityInput: (name: string): Target =>
    Target.the(`the quantity of "${name}"`).locatedBy((page) =>
      line(name).locate(page).getByRole('spinbutton'),
    ),
  increaseQuantityButton: (name: string): Target =>
    Target.the(`the + button of "${name}"`).locatedBy((page) =>
      line(name).locate(page).getByRole('button', { name: '+', exact: true }),
    ),
  decreaseQuantityButton: (name: string): Target =>
    Target.the(`the - button of "${name}"`).locatedBy((page) =>
      line(name).locate(page).getByRole('button', { name: '-', exact: true }),
    ),
  removeButton: (name: string): Target => inLine(name, 'remove button', '.cart-item-remove'),
  /** Text such as "Size: M | Color: Green". */
  options: (name: string): Target => inLine(name, 'options', '.cart-item-options'),
  unitPrice: (name: string): Target => inLine(name, 'unit price', '.cart-col-price'),
  lineSubtotal: (name: string): Target => inLine(name, 'line subtotal', '.cart-col-subtotal'),
  emptyCartHeading: Target.the('the empty cart heading').locatedBy((page) =>
    page.getByRole('heading', { name: 'Your cart is empty' }),
  ),
  continueShoppingLink: Target.the('the Continue Shopping link').locatedBy((page) =>
    page.getByRole('link', { name: 'Continue Shopping' }),
  ),
  checkoutButton: Target.the('the Proceed to Checkout button').locatedBy((page) =>
    page.getByRole('button', { name: 'Proceed to Checkout' }),
  ),
  /** "Order Summary" block (`div.cart-summary`): used for component screenshots. */
  summaryBlock: Target.the('the cart order summary').locatedBy((page) => page.locator('.cart-summary')),
};
