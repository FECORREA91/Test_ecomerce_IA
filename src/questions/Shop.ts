import { Question } from '../screenplay/Question';
import { AccountUI } from '../ui/AccountUI';
import { CartUI } from '../ui/CartUI';
import { HomeUI } from '../ui/HomeUI';
import { OrderConfirmationUI } from '../ui/OrderConfirmationUI';
import { OrderSummaryUI } from '../ui/OrderSummaryUI';
import type { OrderSummaryScope, SummaryLine } from '../ui/OrderSummaryUI';
import type { ProductCardsUI } from '../ui/ProductCardsUI';
import { ProductUI } from '../ui/ProductUI';
import type { Target } from '../ui/Target';
import { parsePrice } from '../utils/price';

/** Questions that read what the store shows. Web-first assertions on a Target do not need one: `actor.sees(Target)`. */

const priceOf = (target: Target): Question<number> =>
  Question.about(target.toString(), async (actor) => parsePrice(await target.locateFor(actor).innerText()));

const numberIn = (target: Target): Question<number> =>
  Question.about(target.toString(), async (actor) => Number(await target.locateFor(actor).inputValue()));

const summaryLine = (scope: OrderSummaryScope, line: SummaryLine): Question<number> =>
  priceOf(OrderSummaryUI.value(scope, line));

/** Subtotal, shipping, tax and total of the cart, the checkout sidebar or the order confirmation. */
export const OrderSummary = {
  of: (scope: OrderSummaryScope) => ({
    subtotal: (): Question<number> => summaryLine(scope, 'Subtotal'),
    shipping: (): Question<number> => summaryLine(scope, 'Shipping'),
    tax: (): Question<number> => summaryLine(scope, 'Tax'),
    total: (): Question<number> => summaryLine(scope, 'Total'),
  }),
};

export const CartLine = {
  of: (name: string) => ({
    quantity: (): Question<number> => numberIn(CartUI.quantityInput(name)),
    /** Text such as "Size: M | Color: Green". */
    options: (): Question<string> =>
      Question.about(`the options of "${name}"`, (actor) =>
        CartUI.options(name).locateFor(actor).innerText(),
      ),
    unitPrice: (): Question<number> => priceOf(CartUI.unitPrice(name)),
    subtotal: (): Question<number> => priceOf(CartUI.lineSubtotal(name)),
  }),
};

export const ProductDetails = {
  unitPrice: (): Question<number> => priceOf(ProductUI.price),
  quantity: (): Question<number> => numberIn(ProductUI.quantityInput),
};

export const ProductCards = {
  namesIn: (list: ProductCardsUI): Question<string[]> =>
    Question.about(`the product names in ${list.name}`, (actor) =>
      list.names.locateFor(actor).allInnerTexts(),
    ),
  pricesIn: (list: ProductCardsUI): Question<number[]> =>
    Question.about(`the product prices in ${list.name}`, async (actor) =>
      (await list.prices.locateFor(actor).allInnerTexts()).map(parsePrice),
    ),
};

export const OrderConfirmation = {
  /** Order number such as "ORD1797971304571". */
  number: (): Question<string> =>
    Question.about('the order number', (actor) =>
      OrderConfirmationUI.orderNumber.locateFor(actor).innerText(),
    ),
};

export const MyOrders = {
  numbers: (): Question<string[]> =>
    Question.about('the order numbers in My Orders', async (actor) =>
      (await AccountUI.orderHeaders.locateFor(actor).allInnerTexts()).map((text) =>
        text.replace('Order #', '').trim(),
      ),
    ),
  statusOf: (orderNumber: string): Question<string> =>
    Question.about(`the status of order ${orderNumber}`, async (actor) =>
      (await AccountUI.orderStatus(orderNumber).locateFor(actor).innerText()).replace('Status:', '').trim(),
    ),
  totalOf: (orderNumber: string): Question<number> => priceOf(AccountUI.orderTotal(orderNumber)),
};

export const Newsletter = {
  /**
   * Validation message of the newsletter email field; empty when the value is valid.
   * `evaluate` is unavoidable: `validationMessage` is a DOM property the Locator API does not expose.
   */
  validationMessage: (): Question<string> =>
    Question.about('the newsletter email validation message', (actor) =>
      HomeUI.newsletterEmailInput
        .locateFor(actor)
        .evaluate((input: HTMLInputElement) => input.validationMessage),
    ),
};
