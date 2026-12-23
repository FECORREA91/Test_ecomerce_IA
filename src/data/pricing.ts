import type { Product } from './products';

/**
 * Business rules of the storefront, restated here so assertions do not reuse the app's own code.
 * Tax rate in basis points (1000 = 10 %), so the tax is computed with integers only.
 */
export const TAX_RATE_BPS = 1000;

const BPS_DENOMINATOR = 10_000;

export const SHIPPING = { standard: 5, express: 15, overnight: 25 } as const;

export type ShippingMethod = keyof typeof SHIPPING;

export interface PricedLine {
  readonly product: Pick<Product, 'price'>;
  /** Positive integer. Defaults to 1. */
  readonly quantity?: number;
}

export interface ExpectedTotals {
  readonly subtotal: number;
  readonly tax: number;
  readonly shipping: number;
  readonly total: number;
}

const toCents = (amount: number): number => Math.round(amount * 100);

/** Tax in cents, rounded half up with integer arithmetic only. */
export function taxCentsFor(subtotalCents: number): number {
  return Math.floor((subtotalCents * TAX_RATE_BPS + BPS_DENOMINATOR / 2) / BPS_DENOMINATOR);
}

function quantityOf(line: PricedLine): number {
  const quantity = line.quantity ?? 1;
  if (!Number.isInteger(quantity) || quantity < 1) {
    throw new Error(`expectedTotals: la cantidad debe ser un entero positivo y llegó ${quantity}`);
  }
  return quantity;
}

/**
 * Expected cart totals, computed in integer cents (tax rounded half up to the
 * cent) and returned in dollars with two decimals. Independent of the app.
 *
 * Known divergence: the app computes `subtotal * 0.10` in floating point and prints it with
 * `toFixed(2)`, so a half-cent tax can round down there (subtotal $0.15 -> app $0.01, half up $0.02).
 * No catalog price can trigger it (every price is a multiple of $0.20), so it is only reachable
 * with a seeded cart; see `seed-contract.spec.ts`.
 */
export function expectedTotals(
  lines: readonly PricedLine[],
  method: ShippingMethod = 'standard',
): ExpectedTotals {
  const subtotalCents = lines.reduce((sum, line) => sum + toCents(line.product.price) * quantityOf(line), 0);
  const taxCents = taxCentsFor(subtotalCents);
  const shippingCents = toCents(SHIPPING[method]);
  return {
    subtotal: subtotalCents / 100,
    tax: taxCents / 100,
    shipping: shippingCents / 100,
    total: (subtotalCents + taxCents + shippingCents) / 100,
  };
}
