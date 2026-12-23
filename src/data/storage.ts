import { createHash } from 'node:crypto';
import type { NewUser, PaymentInfo, ShippingInfo } from './customer';
import type { ShippingMethod } from './pricing';
import type { Product } from './products';

/**
 * Shapes the storefront keeps in `localStorage` (read from js/cart.js, js/auth.js
 * and js/checkout.js). Only the seeding code and its contract test depend on this.
 */
export const STORAGE_KEYS = {
  cart: 'lumaCart',
  users: 'lumaUsers',
  session: 'lumaUser',
  lastOrder: 'lumaLastOrder',
  newsletter: 'lumaNewsletterSubscribers',
} as const;

export interface CartLine {
  readonly product: Product;
  /** Defaults to 1. */
  readonly quantity?: number;
  /** Defaults to "M" when the product has it, otherwise its first size. */
  readonly size?: string;
  /** Defaults to the product's only color. */
  readonly color?: string;
}

export interface StoredCartItem {
  readonly id: string;
  readonly name: string;
  readonly price: number;
  readonly image: string;
  readonly quantity: number;
  readonly selectedSize: string;
  readonly selectedColor: string;
  readonly category: string;
  readonly subcategory: string;
}

export interface StoredOrder {
  readonly orderId: string;
  readonly cartId: string;
  readonly date: string;
  readonly items: readonly StoredCartItem[];
  readonly shippingInfo: ShippingInfo & { readonly shippingMethod: ShippingMethod };
  readonly paymentInfo: { readonly cardLast4: string; readonly cardType: string };
  readonly subtotal: number;
  readonly shipping: number;
  readonly tax: number;
  readonly total: number;
  readonly status: string;
}

export interface StoredUser {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string;
  /** btoa(password), as the app stores it. */
  readonly password: string;
  readonly createdAt: string;
  readonly orders: readonly StoredOrder[];
}

export interface StoredSession {
  readonly id: string;
  readonly firstName: string;
  readonly lastName: string;
  readonly email: string;
}

export function toStoredCartItem(line: CartLine): StoredCartItem {
  const { product } = line;
  const sizes: readonly string[] = product.sizes;
  const defaultSize = sizes.includes('M') ? 'M' : sizes[0];
  if (defaultSize === undefined) throw new Error(`Product ${product.sku} has no sizes`);
  return {
    id: product.sku,
    name: product.name,
    price: product.price,
    image: product.image,
    quantity: line.quantity ?? 1,
    selectedSize: line.size ?? defaultSize,
    selectedColor: line.color ?? product.color,
    category: product.category,
    subcategory: product.subcategory,
  };
}

/**
 * Same encoding as the app's `btoa(password)`: the text is read as Latin-1, one byte per
 * character. `Buffer.from(text, 'utf8')` would silently produce another value for
 * non-Latin-1 text; this throws exactly where `btoa` throws.
 */
export function encodeLikeBtoa(text: string): string {
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0;
    if (code > 0xff) {
      throw new Error(
        `encodeLikeBtoa: U+${code.toString(16).toUpperCase().padStart(4, '0')} está fuera de Latin-1 y btoa lo rechazaría`,
      );
    }
  }
  return Buffer.from(text, 'latin1').toString('base64');
}

/** Same id the app derives: first 16 bytes of SHA-256 of the trimmed, lowercased email, in hex. */
export function userIdFor(email: string): string {
  return createHash('sha256').update(email.toLowerCase().trim()).digest().subarray(0, 16).toString('hex');
}

export function encodeStoredUser(user: NewUser, orders: readonly StoredOrder[] = []): StoredUser {
  return {
    id: userIdFor(user.email),
    firstName: user.firstName,
    lastName: user.lastName,
    email: user.email,
    password: encodeLikeBtoa(user.password),
    createdAt: new Date().toISOString(),
    orders,
  };
}

export function toSession(user: NewUser): StoredSession {
  return { id: userIdFor(user.email), firstName: user.firstName, lastName: user.lastName, email: user.email };
}

export function paymentSummary(payment: PaymentInfo): StoredOrder['paymentInfo'] {
  return { cardLast4: payment.cardNumber.replace(/\D/g, '').slice(-4), cardType: 'Visa' };
}

/** One entry of `adobeDataLayer`: an event (`event` is a string) or a plain data push. */
export type DataLayerEvent = Readonly<Record<string, unknown>>;

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null && !Array.isArray(value);

const isString = (value: unknown): value is string => typeof value === 'string';

const isNumber = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);

const hasStrings = (value: Record<string, unknown>, keys: readonly string[]): boolean =>
  keys.every((key) => isString(value[key]));

/** A cart line as the app stores it in `lumaCart`. */
export function isCartLine(value: unknown): value is StoredCartItem {
  return (
    isRecord(value) &&
    hasStrings(value, ['id', 'name', 'image', 'selectedSize', 'selectedColor', 'category', 'subcategory']) &&
    isNumber(value.price) &&
    isNumber(value.quantity)
  );
}

export function isStoredSession(value: unknown): value is StoredSession {
  return isRecord(value) && hasStrings(value, ['id', 'firstName', 'lastName', 'email']);
}

export function isStoredUser(value: unknown): value is StoredUser {
  return (
    isRecord(value) &&
    hasStrings(value, ['id', 'firstName', 'lastName', 'email', 'password', 'createdAt']) &&
    Array.isArray(value.orders)
  );
}

export function isDataLayerEvent(value: unknown): value is DataLayerEvent {
  return isRecord(value) && (value.event === undefined || isString(value.event));
}

/** Describes type and keys only, never values: stored users hold credentials. */
function describeShape(value: unknown): string {
  if (Array.isArray(value)) return `un array de ${value.length} elementos`;
  if (isRecord(value)) return `un objeto con las claves [${Object.keys(value).join(', ')}]`;
  return value === null ? 'null' : `un ${typeof value}`;
}

function parseJson(source: string, raw: string): unknown {
  try {
    return JSON.parse(raw);
  } catch (error) {
    throw new Error(
      `${source} no es JSON válido: ${error instanceof Error ? error.message : String(error)}`,
      { cause: error },
    );
  }
}

/** Checks an array already read from the page (e.g. returned by `page.evaluate`) and every element. */
export function checkList<T>(source: string, parsed: unknown, guard: (item: unknown) => item is T): T[] {
  if (!Array.isArray(parsed)) {
    throw new Error(
      `${source} no tiene la forma esperada: se esperaba un array y llegó ${describeShape(parsed)}`,
    );
  }
  const badIndex = parsed.findIndex((item) => !guard(item));
  if (badIndex >= 0) {
    throw new Error(
      `${source} no tiene la forma esperada: el elemento ${badIndex} es ${describeShape(parsed[badIndex])}`,
    );
  }
  return parsed as T[];
}

/** Parses a JSON array read from the page and checks every element. Absent (`null`) means empty. */
export function parseStoredList<T>(
  source: string,
  raw: string | null,
  guard: (item: unknown) => item is T,
): T[] {
  return raw === null ? [] : checkList(source, parseJson(source, raw), guard);
}

/** Parses a single JSON value read from the page and checks it. Absent (`null`) stays `null`. */
export function parseStoredValue<T>(
  source: string,
  raw: string | null,
  guard: (item: unknown) => item is T,
): T | null {
  if (raw === null) return null;
  const parsed = parseJson(source, raw);
  if (!guard(parsed)) throw new Error(`${source} no tiene la forma esperada: ${describeShape(parsed)}`);
  return parsed;
}
