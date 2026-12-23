import { Click } from '../interactions/Click';
import { Enter } from '../interactions/Enter';
import { Check, Select, Uncheck } from '../interactions/Form';
import { Focus, Press, Tab } from '../interactions/Keyboard';
import { Task } from '../screenplay/Activity';
import type { Activity } from '../screenplay/Activity';
import { CategoryUI } from '../ui/CategoryUI';
import type { SortOption } from '../ui/CategoryUI';
import { HeaderUI } from '../ui/HeaderUI';
import { HomeUI } from '../ui/HomeUI';
import type { ProductCardsUI } from '../ui/ProductCardsUI';
import { ProductUI } from '../ui/ProductUI';

// The catalog repeats some products ("Lucia Cross-Fit Bra"): open the first card with that name.
const openFrom = (list: ProductCardsUI, name: string): Activity =>
  Task.where(`opens "${name}" from ${list.name}`, Click.on(list.firstCard(name)));

export const OpenProduct = {
  fromHotSellers: (name: string): Activity => openFrom(HomeUI.hotSellers, name),
  fromTheListing: (name: string): Activity => openFrom(CategoryUI.products, name),
  fromRelatedProducts: (name: string): Activity => openFrom(ProductUI.relatedProducts, name),
};

export const Search = {
  theStoreFor: (term: string): Activity =>
    Task.where(
      `searches the store for "${term}"`,
      Enter.theValue(term).into(HeaderUI.searchInput),
      Press.keyIn('Enter', HeaderUI.searchInput),
    ),
};

export const Filter = {
  by: (label: string): Activity =>
    Task.where(`filters by "${label}"`, Check.the(CategoryUI.filterOption(label))),
  removing: (label: string): Activity =>
    Task.where(`removes the filter "${label}"`, Uncheck.the(CategoryUI.filterOption(label))),
};

export const SortProducts = {
  by: (option: SortOption): Activity =>
    Task.where(`sorts the products by "${option}"`, Select.option(option).from(CategoryUI.sortSelect)),
};

export const ReachHotSellers = {
  /**
   * Starts at the hero link and tabs towards the Hot Sellers cards (up to `maxPresses`).
   * Whether a card got the focus is a question: `FocusedElement.isWithin(HomeUI.hotSellers.cards)`.
   */
  withTheKeyboard: (maxPresses = 40): Activity =>
    Task.where(
      'tabs from the hero towards the Hot Sellers cards',
      Focus.on(HomeUI.heroShopLink),
      Tab.untilTheFocusReaches(HomeUI.hotSellers.cards, maxPresses),
    ),
};
