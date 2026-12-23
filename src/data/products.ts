/**
 * Minimal Luma catalog used by the tests. Values come from the storefront's
 * `js/products.js` (2026-12-22); if the site changes them, update them here only.
 * Names are not unique in the catalog (e.g. "Sylvia Capri" exists as LLWP11 and
 * LLWP11.1-28), so identify products by `sku`.
 */
export interface Product {
  /** The app calls it `id`; it is shown as "SKU" on the product page. */
  readonly sku: string;
  readonly name: string;
  readonly price: number;
  readonly category: 'women' | 'men' | 'equipment';
  readonly subcategory: string;
  readonly image: string;
  /** Every catalog product has exactly one color. */
  readonly color: string;
  readonly sizes: readonly string[];
}

const CLOTHING_SIZES = ['XS', 'S', 'M', 'L', 'XL'] as const;
const MEN_SIZES = ['S', 'M', 'L', 'XL', 'XXL'] as const;

export const products = {
  sylviaCapri: {
    sku: 'LLWP11.1-28',
    name: 'Sylvia Capri',
    price: 33.6,
    category: 'women',
    subcategory: 'bottoms',
    image: 'images/wp11-green_main.jpg',
    color: 'Green',
    sizes: CLOTHING_SIZES,
  },
  portiaCapri: {
    sku: 'LLWP13.2-30',
    name: 'Portia Capri',
    price: 39.2,
    category: 'women',
    subcategory: 'bottoms',
    image: 'images/wp13-orange_main.jpg',
    color: 'Orange',
    sizes: CLOTHING_SIZES,
  },
  /** Same name and price as `portiaCapri` but another SKU and color: useful for "different variant" cases. */
  portiaCapriBlue: {
    sku: 'LLWP13.1-28',
    name: 'Portia Capri',
    price: 39.2,
    category: 'women',
    subcategory: 'bottoms',
    image: 'images/wp13-blue_main.jpg',
    color: 'Blue',
    sizes: CLOTHING_SIZES,
  },
  deirdreCapri: {
    sku: 'LLWP12.1-28',
    name: 'Deirdre Relaxed-Fit Capri',
    price: 50.4,
    category: 'women',
    subcategory: 'bottoms',
    image: 'images/wp12-gray_main.jpg',
    color: 'Gray',
    sizes: CLOTHING_SIZES,
  },
  luciaBra: {
    sku: 'LLWB05.1-XS',
    name: 'Lucia Cross-Fit Bra',
    price: 39,
    category: 'women',
    subcategory: 'sports-bras',
    image: 'images/wb05-black_main.jpg',
    color: 'Black',
    sizes: CLOTHING_SIZES,
  },
  zeppelinPant: {
    sku: 'LLMP08',
    name: 'Zeppelin Yoga Pant',
    price: 65.6,
    category: 'men',
    subcategory: 'bottoms',
    image: 'images/mp08-green_main.jpg',
    color: 'Green',
    sizes: MEN_SIZES,
  },
  cronusPant: {
    sku: 'LLMP12',
    name: 'Cronus Yoga Pant',
    price: 38.4,
    category: 'men',
    subcategory: 'bottoms',
    image: 'images/mp12-black_main.jpg',
    color: 'Black',
    sizes: MEN_SIZES,
  },
  questBand: {
    sku: '24-UG01',
    name: 'Quest Lumaflex Band',
    price: 19,
    category: 'equipment',
    subcategory: 'fitness-equipment',
    image: 'images/ug01-bk-0.jpg',
    color: 'Black',
    sizes: ['One Size'],
  },
  /** Equipment with real size choices (8ft / 10ft). */
  waterBottle: {
    sku: '24-UG06',
    name: 'Affirm Water Bottle',
    price: 7,
    category: 'equipment',
    subcategory: 'fitness-equipment',
    image: 'images/ug06-lb-0.jpg',
    color: 'Blue',
    sizes: ['8ft', '10ft'],
  },
} as const satisfies Record<string, Product>;
