/** Converts UI price text such as "$1,168.50" into a number (1168.5). Throws if it has no valid number. */
export function parsePrice(text: string): number {
  const value = /\d/.test(text) ? Number(text.replace(/[^0-9.-]/g, '')) : Number.NaN;
  if (!Number.isFinite(value)) {
    throw new Error(`Cannot parse a price from "${text}"`);
  }
  return value;
}
