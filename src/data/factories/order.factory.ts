import { expectedTotals } from '../pricing';
import type { ShippingMethod } from '../pricing';
import { paymentSummary, toStoredCartItem } from '../storage';
import type { CartLine, StoredOrder } from '../storage';
import { buildPaymentInfo, buildShippingInfo } from './user.factory';

export interface OrderOptions {
  readonly lines: readonly CartLine[];
  readonly method?: ShippingMethod;
}

/** A processed order as the app stores it in `lumaUsers[].orders`; totals come from `expectedTotals`. */
export function buildOrder(options: OrderOptions, overrides: Partial<StoredOrder> = {}): StoredOrder {
  const method = options.method ?? 'standard';
  const totals = expectedTotals(options.lines, method);
  const now = Date.now();
  return {
    orderId: `ORD${now}${Math.floor(Math.random() * 1000)}`,
    cartId: `CART-${now}-qa`,
    date: new Date(now).toISOString(),
    items: options.lines.map(toStoredCartItem),
    shippingInfo: { ...buildShippingInfo(), shippingMethod: method },
    paymentInfo: paymentSummary(buildPaymentInfo()),
    ...totals,
    status: 'Processing',
    ...overrides,
  };
}
