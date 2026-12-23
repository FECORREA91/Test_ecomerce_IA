import { Target } from './Target';

/** Id prefix of each page that renders the subtotal / shipping / tax / total block. */
export type OrderSummaryScope = 'cart' | 'checkout' | 'order';

export type SummaryLine = 'Subtotal' | 'Shipping' | 'Tax' | 'Total';

/**
 * Subtotal, shipping, tax and total shown in the cart, the checkout sidebar and the order
 * confirmation. The values are bare spans (no role, no test id) whose ids follow
 * `<scope>Subtotal`, `<scope>Shipping`, `<scope>Tax`, `<scope>Total`.
 */
export const OrderSummaryUI = {
  value: (scope: OrderSummaryScope, line: SummaryLine): Target =>
    Target.the(`the ${scope} ${line.toLowerCase()}`).locatedBy((page) => page.locator(`#${scope}${line}`)),
};
