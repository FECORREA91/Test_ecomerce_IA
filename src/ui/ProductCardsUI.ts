import { Target } from './Target';

/** Targets of one product grid, built for its container. */
export interface ProductCardsUI {
  readonly name: string;
  readonly cards: Target;
  /** Cards with that product name (the catalog repeats some products: may match several). */
  card(productName: string): Target;
  /** First card with that product name. */
  firstCard(productName: string): Target;
  /** Name headings of every card. */
  readonly names: Target;
  /** Price of every card. */
  readonly prices: Target;
}

/**
 * Product tiles shared by the home ("Hot Sellers"), category and product ("Related Products")
 * pages, scoped to the grid's container.
 *
 * The cards are `div.product-card` with an `onclick` and no role, so they cannot be found with
 * getByRole: the class is the only stable hook. Name and price inside the card use role/class.
 */
export function productCardsIn(name: string, container: Target): ProductCardsUI {
  const cards = Target.the(`the ${name} cards`).locatedBy((page) =>
    container.locate(page).locator('.product-card'),
  );
  const card = (productName: string): Target =>
    Target.the(`the "${productName}" card in ${name}`).locatedBy((page) =>
      cards.locate(page).filter({ has: page.getByRole('heading', { name: productName, exact: true }) }),
    );
  return {
    name,
    cards,
    card,
    firstCard: (productName) =>
      Target.the(`the first "${productName}" card in ${name}`).locatedBy((page) =>
        card(productName).locate(page).first(),
      ),
    names: Target.the(`the product names in ${name}`).locatedBy((page) =>
      cards.locate(page).getByRole('heading'),
    ),
    prices: Target.the(`the product prices in ${name}`).locatedBy((page) =>
      cards.locate(page).locator('.product-price'),
    ),
  };
}
